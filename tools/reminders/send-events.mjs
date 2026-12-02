// Sends activity pushes: a wearer uploads today's verification (to their keyholder), a keyholder
// accepts an invite / assigns a task / reviews a task (to the wearer), a wearer reports a task done
// (to the keyholder), a report is reviewed (to the reporter), an age check is decided (to the account),
// and admins hear about anything new waiting in the admin console (adminPushSubscriptions).
// Runs every 5 minutes as a step of .github/workflows/password-resets.yml (started by cron-job.org).
// Nothing is written by clients for this: the job reads what changed since its last run and keeps its
// own cursor in pushEventState/main (no client can read or write it).
// Env: FIREBASE_SERVICE_ACCOUNT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import webpush from "web-push";
import { buildEvents, buildAdminEvents, adminPayload, eventAllowed, eventPayload, pruneSent, scanWindow } from "./events.mjs";

const missing = ["FIREBASE_SERVICE_ACCOUNT", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"].filter(name => !process.env[name]);
if (missing.length) {
  // Not an error: the password-reset job this runs beside must keep working without push set up.
  console.log(`Activity pushes skipped, missing configuration: ${missing.join(", ")}`);
  process.exit(0);
}

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

const now = new Date();
const stateRef = db.collection("pushEventState").doc("main");
const stateSnap = await stateRef.get();
const state = stateSnap.exists ? stateSnap.data() : {};
const { since, until } = scanWindow(state, now);
const sinceTs = Timestamp.fromDate(new Date(since));
const sent = pruneSent(state.sent, now);

const rows = snapshot => snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
const iso = value => typeof value?.toDate === "function" ? value.toDate().toISOString() : value;
// createdAt/completedAt/reviewedAt on these are ISO strings written by the client.
const recent = (name, field, fields) => db.collection(name).where(field, ">", since).select(...fields).get().then(rows);
const [submissions, links, tasksCreated, tasksDone, tasksReviewed, reports, members, keyholders, lockRequested, lockReviewed] = await Promise.all([
  recent("submissions", "createdAt", ["ownerId", "displayName", "createdAt"]),
  recent("keyholderLinks", "createdAt", ["wearerId", "keyholderId", "keyholderName", "wearerName", "createdAt"]),
  recent("keyholderTasks", "createdAt", ["wearerId", "keyholderId", "dueDate", "status", "createdAt"]),
  recent("keyholderTasks", "completedAt", ["wearerId", "keyholderId", "status", "completedAt"]),
  recent("keyholderTasks", "reviewedAt", ["wearerId", "keyholderId", "status", "reviewedAt"]),
  // Admin decisions carry server timestamps.
  db.collection("reports").where("reviewedAt", ">", sinceTs).select("reporterId", "status", "reviewedAt").get().then(rows),
  db.collection("members").where("verification.reviewedAt", ">", sinceTs).select("verification").get().then(rows),
  db.collection("keyholders").where("verification.reviewedAt", ">", sinceTs).select("verification").get().then(rows),
  db.collection("members").where("lockProof.requestedAt", ">", sinceTs).select("lockProof").get().then(rows),
  db.collection("members").where("lockProof.reviewedAt", ">", sinceTs).select("lockProof").get().then(rows)
]);
const lockProofs = [...lockRequested, ...lockReviewed].map(item => ({ ...item,
  lockProof: { ...item.lockProof, requestedAt: iso(item.lockProof?.requestedAt), reviewedAt: iso(item.lockProof?.reviewedAt) } }));
const verifications = [
  ...members.map(item => ({ ...item, kind: "member" })),
  ...keyholders.map(item => ({ ...item, kind: "keyholder" }))
].map(item => ({ ...item, verification: { ...item.verification, reviewedAt: iso(item.verification?.reviewedAt) } }));

// Current keyholder of each wearer involved in an upload or a finished task.
const wearerIds = [...new Set([...submissions.map(item => item.ownerId), ...tasksDone.map(item => item.wearerId)].filter(Boolean))];
const linksByWearer = new Map();
for (const wearerId of wearerIds) {
  const link = await db.collection("keyholderLinks").doc(wearerId).get();
  if (link.exists) linksByWearer.set(wearerId, link.data());
}

// Admin console work: new age checks, lock-wearing proofs, reports, feedback, task ideas, self-deleted accounts.
// Every query is optional so one missing index never blocks the member pushes above.
const optional = promise => promise.catch(error => { console.error(`Admin push query failed: ${error?.message || error}`); return []; });
const adminDevices = await optional(db.collection("adminPushSubscriptions").get().then(rows));
let adminEvents = [];
if (adminDevices.length) {
  const adminIds = (await db.collection("admins").get()).docs.map(item => item.id);
  const [memberChecks, keyholderChecks, newLockProofs, newReports, newFeedback, newIdeas, deletions] = await Promise.all([
    optional(recent("members", "verification.submittedAt", ["verification", "profile.displayName", "username"])),
    optional(recent("keyholders", "verification.submittedAt", ["verification", "displayName", "username"])),
    optional(recent("members", "lockProof.submittedAt", ["lockProof", "profile.displayName", "username"])),
    optional(recent("reports", "createdAt", ["status", "createdAt"])),
    optional(recent("feedback", "createdAtIso", ["displayName", "username", "createdAtIso"])),
    optional(recent("taskIdeas", "createdAt", ["displayName", "status", "createdAt"])),
    optional(recent("members", "deletedAt", ["username", "deactivation", "deletedAt"]))
  ]);
  const devices = new Set(adminDevices.map(item => item.id));
  adminEvents = buildAdminEvents({ ageChecks: [...memberChecks, ...keyholderChecks], lockProofs: newLockProofs, reports: newReports,
    feedback: newFeedback, ideas: newIdeas, deletions }, adminIds.filter(id => devices.has(id)));
}

const events = [...buildEvents({ submissions, links, tasksCreated, tasksDone, tasksReviewed, reports, verifications, lockProofs }, linksByWearer), ...adminEvents]
  .filter(event => !sent[event.key]);
let delivered = 0, noDevice = 0, switchedOff = 0, removed = 0, failed = 0;
const subscriptions = new Map(), adminSubscriptions = new Map(), preferences = new Map();
const cached = async (cache, name, uid) => {
  if (!cache.has(uid)) { const snap = await db.collection(name).doc(uid).get(); cache.set(uid, snap.exists ? { ref: snap.ref, data: snap.data() } : null); }
  return cache.get(uid);
};

for (const event of events) {
  const admin = event.channel === "admin";
  const subscription = admin ? await cached(adminSubscriptions, "adminPushSubscriptions", event.recipient) : await cached(subscriptions, "pushSubscriptions", event.recipient);
  // Handled either way: an event is never sent later, e.g. when the member turns push on tomorrow.
  sent[event.key] = now.toISOString();
  if (!subscription) { noDevice++; continue; }
  const prefs = admin ? null : await cached(preferences, "memberPreferences", event.recipient);
  if (!admin && !eventAllowed(event, prefs?.data)) { switchedOff++; continue; }
  const data = subscription.data;
  try {
    await webpush.sendNotification(
      { endpoint: data.endpoint, keys: { p256dh: data.p256dh, auth: data.auth } },
      JSON.stringify(admin ? adminPayload(event) : eventPayload(event, data.language)),
      { TTL: 24 * 60 * 60, urgency: "normal" }
    );
    delivered++;
  } catch (error) {
    if (error?.statusCode === 404 || error?.statusCode === 410) {
      await subscription.ref.delete();
      (admin ? adminSubscriptions : subscriptions).set(event.recipient, null);
      removed++;
    } else {
      failed++;
      delete sent[event.key]; // try again next run (still inside the look-back window)
      console.error(`Activity push failed for one subscription: ${error?.statusCode || ""} ${error?.message || error}`);
    }
  }
}

await stateRef.set({ cursor: until, sent, updatedAt: Timestamp.fromDate(now) });
// Only counts are logged: this repository's Actions logs are public.
console.log(JSON.stringify({ at: until, since, events: events.length, delivered, noDevice, switchedOff, removed, failed }));
