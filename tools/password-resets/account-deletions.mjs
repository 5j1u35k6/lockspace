// Removes deactivated members for good when an admin asked for it in the admin console
// (accountDeletions/{uid}). Runs after the password resets in password-resets.yml.
// Keeps a short history in deletedAccounts/{uid} so admins remember what happened.
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

export async function processAccountDeletions() {
  const auth = getAuth(), db = getFirestore();
  const requests = await db.collection("accountDeletions").limit(20).get();
  let done = 0, refused = 0;
  for (const item of requests.docs) {
    const uid = item.id, request = item.data();
    try {
      const [member, admin] = await Promise.all([db.doc(`members/${uid}`).get(), db.doc(`admins/${uid}`).get()]);
      if (!member.exists || member.data().deleted !== true || admin.exists) {
        refused++;
        await item.ref.delete();
        continue;
      }
      const user = await auth.getUser(uid).catch(error => { if (error?.code === "auth/user-not-found") return null; throw error; });
      const name = (user?.email || "").endsWith("@members.lockspace.app")
        ? user.email.split("@")[0]
        : String(member.data().username || "").trim().toLowerCase();
      const data = member.data();
      const batch = db.batch();
      batch.set(db.doc(`deletedAccounts/${uid}`), {
        username: data.username || name, deletedAt: data.deletedAt || null, deactivation: data.deactivation || null,
        removedBy: request.requestedBy || "", removedAt: new Date().toISOString(), at: FieldValue.serverTimestamp()
      });
      batch.delete(member.ref);
      if (name) {
        const claim = await db.doc(`usernames/${name}`).get();
        if (claim.exists && claim.data().uid === uid) batch.delete(claim.ref);
      }
      for (const path of [`keyholders/${uid}`, `memberPrivate/${uid}`, `birthProofs/${uid}`, `recoveryKeys/${uid}`, `memberPreferences/${uid}`, `memberStreaks/${uid}`, `pushSubscriptions/${uid}`])
        batch.delete(db.doc(path));
      batch.delete(item.ref);
      if (user) await auth.deleteUser(uid);
      await batch.commit();
      done++;
    } catch (error) {
      console.error(`Account deletion ${uid} failed:`, error?.code || error?.message);
    }
  }
  console.log(`Account deletions: ${done} done, ${refused} refused.`);
}
