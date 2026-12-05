// Processes password-reset requests filed from the sign-in page (passwordResets/{username}).
// Runs every 5 minutes from .github/workflows/password-resets.yml (cron-job.org).
// Env: FIREBASE_SERVICE_ACCOUNT (service-account JSON, same secret as streak reminders) and
// RESET_PRIVATE_KEY (PEM; opens requests sealed by reset-seal.js in the browser).
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { decideReset, openSealed } from "./reset-core.mjs";
import { processAccountDeletions } from "./account-deletions.mjs";

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.log("FIREBASE_SERVICE_ACCOUNT is not set; nothing to do.");
  process.exit(0);
}
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const auth = getAuth(), db = getFirestore();

const requests = await db.collection("passwordResets").limit(50).get();
let done = 0, invalid = 0;
const privateKey = process.env.RESET_PRIVATE_KEY || "";
let waiting = 0;
for (const item of requests.docs) {
  const data = item.data();
  // Sealed requests wait (they expire after 24 hours) until the RESET_PRIVATE_KEY secret is set.
  if (data.sealed && !privateKey) { waiting++; continue; }
  // Requests filed before 6.7.2 carry code/newPassword in plain text; they are still honoured.
  const secret = data.sealed ? openSealed(data.sealed, privateKey) : { code: data.code, newPassword: data.newPassword };
  let outcome = "invalid";
  try {
    if (secret) outcome = await decideReset({ username: data.username, ...secret, createdAtMs: data.createdAt?.toMillis?.() }, {
      findUid: email => auth.getUserByEmail(email).then(user => user.uid, () => null),
      readHash: uid => db.doc(`recoveryKeys/${uid}`).get().then(snap => snap.exists ? snap.data().hash : null),
      setPassword: async (uid, password) => { await auth.updateUser(uid, { password }); await auth.revokeRefreshTokens(uid); },
      dropKey: uid => db.doc(`recoveryKeys/${uid}`).delete()
    });
  } catch (error) {
    console.error(`Reset ${item.id} failed:`, error?.code || error?.message);
  }
  outcome === "done" ? done++ : invalid++;
  const batch = db.batch();
  if (typeof data.statusId === "string" && /^[A-Za-z0-9]{32}$/.test(data.statusId))
    batch.set(db.doc(`passwordResetStatus/${data.statusId}`), { status: outcome, at: FieldValue.serverTimestamp() });
  batch.delete(item.ref);
  await batch.commit();
}
console.log(`Password resets: ${done} done, ${invalid} refused.`);
if (waiting) console.error(`${waiting} sealed reset request(s) are waiting: add the RESET_PRIVATE_KEY secret.`);

await processAccountDeletions();
