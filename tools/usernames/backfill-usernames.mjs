// Fills usernames/{name} = { uid } for every existing account, so the signup screen
// can say a name is taken. New accounts claim their own name on sign-in; this covers
// accounts that existed before that. Safe to run again (it only writes missing names).
// Env: FIREBASE_SERVICE_ACCOUNT (same secret as password resets and streak reminders).
import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
  console.log("FIREBASE_SERVICE_ACCOUNT is not set; nothing to do.");
  process.exit(0);
}
initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const auth = getAuth(), db = getFirestore();
const SUFFIX = "@members.lockspace.app";

let pageToken, seen = 0, written = 0;
do {
  const page = await auth.listUsers(1000, pageToken);
  pageToken = page.pageToken;
  const names = page.users
    .filter(user => user.email?.endsWith(SUFFIX))
    .map(user => ({ name: user.email.slice(0, -SUFFIX.length), uid: user.uid }))
    .filter(item => /^[a-z0-9._-]{3,24}$/.test(item.name));
  seen += names.length;
  for (let i = 0; i < names.length; i += 100) {
    const chunk = names.slice(i, i + 100);
    const existing = await db.getAll(...chunk.map(item => db.doc(`usernames/${item.name}`)));
    const batch = db.batch();
    let count = 0;
    chunk.forEach((item, index) => {
      if (existing[index].exists) return;
      batch.set(db.doc(`usernames/${item.name}`), { uid: item.uid });
      count++;
    });
    if (count) await batch.commit();
    written += count;
  }
} while (pageToken);
console.log(`Usernames: ${seen} accounts, ${written} names added.`);
