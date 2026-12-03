// Nightly maintenance digest (.github/workflows/maintenance-digest.yml, started by the owner's daily
// Claude maintenance task). Collects what members ran into since the last run: new feedback, script
// errors from error-report.js (clientErrors) and the open admin queues, then writes an ENCRYPTED file
// (see crypto.mjs) because this repository and its workflow artifacts are public. The log only says
// whether it worked. Also deletes clientErrors older than 14 days so the free Firestore quota stays small.
// Env: FIREBASE_SERVICE_ACCOUNT, DIGEST_HOURS (default 26), DIGEST_OUT (default digest.enc.json).
import fs from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { encryptDigest } from "./crypto.mjs";

if (!process.env.FIREBASE_SERVICE_ACCOUNT) { console.error("FIREBASE_SERVICE_ACCOUNT is missing"); process.exit(1); }
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();

const hours = Math.min(Math.max(Number(process.env.DIGEST_HOURS) || 26, 1), 24 * 14);
const now = new Date();
const since = Timestamp.fromDate(new Date(now.getTime() - hours * 3600000));
const keepErrors = Timestamp.fromDate(new Date(now.getTime() - 14 * 86400000));
const iso = value => typeof value?.toDate === "function" ? value.toDate().toISOString() : value ?? null;
const safe = async (name, run) => { try { return await run(); } catch (error) { return { error: `${name}: ${error.message}` }; } };
const rows = snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
const count = async q => (await q.count().get()).data().count;

const digest = {
  generatedAt: now.toISOString(),
  hours,
  feedback: await safe("feedback", async () => rows(await db.collection("feedback").where("createdAt", ">=", since).orderBy("createdAt", "desc").limit(50).get())
    .map(f => ({ id: f.id, username: f.username, opinion: f.opinion, content: f.content, status: f.status, appVersion: f.appVersion, createdAt: iso(f.createdAt), reply: f.reply ?? f.adminReply ?? null }))),
  openFeedback: await safe("openFeedback", () => count(db.collection("feedback").where("status", "==", "open"))),
  clientErrors: await safe("clientErrors", async () => {
    const list = rows(await db.collection("clientErrors").where("createdAt", ">=", since).orderBy("createdAt", "desc").limit(300).get());
    const groups = new Map();
    for (const e of list) {
      const key = `${e.message}|${e.source}|${e.line}`;
      const group = groups.get(key) || { message: e.message, source: e.source, line: e.line, column: e.column, stack: e.stack, pages: new Set(), versions: new Set(), users: new Set(), agents: new Set(), count: 0, last: null };
      group.count++; group.pages.add(e.page); group.versions.add(e.appVersion); group.users.add(e.userId); group.agents.add(e.userAgent);
      group.last ||= iso(e.createdAt);
      groups.set(key, group);
    }
    return [...groups.values()].sort((a, b) => b.count - a.count).map(g => ({ ...g, pages: [...g.pages], versions: [...g.versions], users: g.users.size, agents: [...g.agents].slice(0, 3) }));
  }),
  queues: {
    pendingReports: await safe("reports", () => count(db.collection("reports").where("status", "==", "pending"))),
    pendingAgeChecks: await safe("ageChecks", () => count(db.collection("members").where("verification.status", "==", "pending"))),
    pendingPasswordResets: await safe("passwordResets", () => count(db.collection("passwordResets")))
  },
  removedOldErrors: await safe("cleanup", async () => {
    const old = await db.collection("clientErrors").where("createdAt", "<", keepErrors).limit(400).get();
    if (old.empty) return 0;
    const batch = db.batch();
    old.docs.forEach(item => batch.delete(item.ref));
    await batch.commit();
    return old.size;
  })
};

// Landing-page numbers (v5.1.0): yesterday's verifications (Taipei date), all-time verifications and the
// share of votes that said 符合條件. Count queries cost one read per 1,000 documents.
const taipeiDate = offsetDays => new Date(now.getTime() + 8 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
digest.publicStats = await safe("publicStats", async () => {
  const [yesterday, total, votes, approved] = await Promise.all([
    count(db.collection("submissions").where("submittedDate", "==", taipeiDate(-1))),
    count(db.collection("submissions")),
    count(db.collection("reviews")),
    count(db.collection("reviews").where("decision", "==", "approved"))
  ]);
  const stats = { yesterdayDate: taipeiDate(-1), yesterdayVerifications: yesterday, totalVerifications: total, totalVotes: votes, matchRate: votes ? Math.round((approved / votes) * 100) : null, updatedAt: now.toISOString() };
  await db.collection("publicStats").doc("summary").set(stats);
  return stats;
});

const publicKey = fs.readFileSync(new URL("./digest-public.pem", import.meta.url), "utf8");
const box = JSON.stringify(encryptDigest(JSON.stringify(digest, null, 2), publicKey));
fs.writeFileSync(process.env.DIGEST_OUT || "digest.enc.json", box);
// Encrypted, so safe in the public log; the maintenance task reads it from here because its network
// cannot download artifacts.
// Hex, not base64: GitHub masks any substring that equals a secret, which base64 text can hit.
console.log(`DIGEST:${Buffer.from(box).toString("hex")}`);
const failed = [digest.feedback, digest.openFeedback, digest.clientErrors, ...Object.values(digest.queues), digest.removedOldErrors, digest.publicStats].filter(part => part?.error).length;
console.log(`Encrypted digest written (${failed} part(s) failed to load).`);
