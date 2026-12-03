// Sends an admin-written push to every member with reminders on, or only to the admin (test).
// Started from the admin console via .github/workflows/push-broadcast.yml (workflow_dispatch).
// Env: FIREBASE_SERVICE_ACCOUNT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT,
//      BROADCAST_TITLE, BROADCAST_BODY, BROADCAST_TRANSLATIONS (JSON {en:{title,body},…}, optional), BROADCAST_AUDIENCE (all|self), BROADCAST_UID (the sending admin).
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import webpush from "web-push";
import { broadcastRequest, broadcastPayload } from "./broadcast.mjs";

const missing = ["FIREBASE_SERVICE_ACCOUNT", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"].filter(name => !process.env[name]);
if (missing.length) { console.error(`Missing configuration: ${missing.join(", ")}`); process.exit(1); }

let request;
try {
  request = broadcastRequest({ title: process.env.BROADCAST_TITLE, body: process.env.BROADCAST_BODY, audience: process.env.BROADCAST_AUDIENCE, uid: process.env.BROADCAST_UID, translations: process.env.BROADCAST_TRANSLATIONS });
} catch (error) { console.error(`Broadcast refused: ${error.message}`); process.exit(1); }

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

// Only an admin may send, and "self" goes only to that admin's own device.
const admin = await db.collection("admins").doc(request.uid).get();
if (!admin.exists) { console.error("Broadcast refused: not an admin"); process.exit(1); }

const docs = request.audience === "self"
  ? [await db.collection("pushSubscriptions").doc(request.uid).get()].filter(item => item.exists)
  : (await db.collection("pushSubscriptions").get()).docs;
const sentAt = new Date();
let sent = 0, removed = 0, failed = 0;
for (const item of docs) {
  const subscription = item.data();
  try {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify(broadcastPayload(request, sentAt, subscription.language)), { TTL: 12 * 60 * 60, urgency: "normal" }
    );
    sent++;
  } catch (error) {
    if (error?.statusCode === 404 || error?.statusCode === 410) { await item.ref.delete(); removed++; }
    else { failed++; console.error(`Broadcast failed for one subscription: ${error?.statusCode || ""} ${error?.message || error}`); }
  }
}
// Broadcast history for the admin console's 推播 tab (v6.0.0); admins only (firestore.rules broadcastLog).
try {
  await db.collection("broadcastLog").add({ title: request.title, body: request.body, audience: request.audience, byUid: request.uid,
    languages: Object.keys(request.translations), total: docs.length, sent, removed, failed, sentAt: sentAt.toISOString() });
} catch (error) { console.error(`Broadcast history not saved: ${error?.message || error}`); }
// The text itself is not logged: this repository's Actions logs are public.
console.log(JSON.stringify({ audience: request.audience, languages: Object.keys(request.translations), total: docs.length, sent, removed, failed }));
