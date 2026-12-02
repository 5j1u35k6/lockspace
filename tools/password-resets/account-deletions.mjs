// Removes deactivated members for good when an admin asked for it in the admin console,
// or when members deleted their own account (我的帳號 → 刪除帳號) (accountDeletions/{uid}).
// Runs after the password resets in password-resets.yml.
// Keeps a short history in deletedAccounts/{uid} so admins remember what happened.
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// Content a member owns, found by [collection, field]. The admin console and the app
// already remove it before deactivating; this sweep catches anything left behind.
export const OWNED_CONTENT = [
  ["submissions", "ownerId"], ["submissionPhotos", "ownerId"], ["reviews", "reviewerId"], ["reports", "reporterId"],
  ["feedback", "userId"], ["dailyMemberTasks", "ownerId"], ["taskIdeas", "ownerId"], ["publicBadges", "ownerId"],
  ["referralCodes", "ownerId"], ["referrals", "inviterId"], ["keyholderInvites", "wearerId"], ["keyholderTasks", "wearerId"],
  ["keyholderTasks", "keyholderId"], ["keyholderLinks", "keyholderId"]
];
// Single documents keyed by the member's uid.
export const OWN_DOCUMENTS = ["keyholders", "memberPrivate", "birthProofs", "lockProofs", "recoveryKeys", "memberPreferences", "memberStreaks",
  "pushSubscriptions", "memberReferrals", "referrals", "keyholderLinks"];

async function sweepOwnedContent(db, uid) {
  const refs = new Map();
  for (const [name, field] of OWNED_CONTENT) {
    const snapshot = await db.collection(name).where(field, "==", uid).get();
    snapshot.docs.forEach(item => refs.set(item.ref.path, item.ref));
  }
  const submissionIds = [...refs.values()].filter(ref => ref.parent.id === "submissions").map(ref => ref.id);
  for (let i = 0; i < submissionIds.length; i += 30) {
    const group = submissionIds.slice(i, i + 30);
    for (const name of ["reviews", "reports"]) {
      const snapshot = await db.collection(name).where("submissionId", "in", group).get();
      snapshot.docs.forEach(item => refs.set(item.ref.path, item.ref));
    }
  }
  const writer = db.bulkWriter();
  for (const ref of refs.values()) void writer.delete(ref).catch(() => {});
  await writer.close();
  return refs.size;
}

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
      const swept = await sweepOwnedContent(db, uid);
      if (swept) console.log(`Account deletion ${uid}: removed ${swept} leftover documents.`);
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
      for (const name of OWN_DOCUMENTS) batch.delete(db.doc(`${name}/${uid}`));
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
