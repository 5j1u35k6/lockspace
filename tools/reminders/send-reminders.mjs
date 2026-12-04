// Sends the daily "task not submitted yet" push to members whose local reminder hour is now.
// Runs every 5 minutes inside .github/workflows/password-resets.yml (cron-job.org trigger), with
// REMINDER_WINDOW_ONLY=1 so runs before the reminder hour exit without reading Firestore.
// .github/workflows/streak-reminders.yml still runs it on demand.
// Env: FIREBASE_SERVICE_ACCOUNT (JSON), VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: or https:).
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
import webpush from "web-push";
import { reminderDue, isValidTimeZone, localDate, localHour, DEFAULT_REMINDER_HOUR, DEFAULT_TIME_ZONE } from "../../streak.js";
import { reminderMessage, reviewSummaryMessage } from "./reminder-copy.mjs";

const required = ["FIREBASE_SERVICE_ACCOUNT", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"];
const missing = required.filter(name => !process.env[name]);
if (missing.length) {
  console.error(`Missing configuration: ${missing.join(", ")}`);
  process.exit(1);
}

// Every member is on Taipei time with the default reminder hour, so earlier runs have nothing to send.
// A GitHub run takes about a minute to reach this step, so the last tick before the reminder hour
// (20:55 Taipei) waits here and sends at 21:00:00 sharp instead of leaving it to the 21:00 tick (~21:01).
// Taipei has no daylight saving, so its hours start on UTC hour boundaries.
if (process.env.REMINDER_WINDOW_ONLY === "1" && localHour(DEFAULT_TIME_ZONE, new Date()) < DEFAULT_REMINDER_HOUR) {
  const untilHour = 3600000 - (Date.now() % 3600000);
  if (localHour(DEFAULT_TIME_ZONE, new Date()) === DEFAULT_REMINDER_HOUR - 1 && untilHour <= 7 * 60000) {
    console.log(JSON.stringify({ at: new Date().toISOString(), waitingMs: untilHour }));
    await new Promise(resolve => setTimeout(resolve, untilHour + 500));
  } else {
    console.log(JSON.stringify({ at: new Date().toISOString(), skipped: "before reminder hour" }));
    process.exit(0);
  }
}

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);

const now = new Date();
const subscriptions = await db.collection("pushSubscriptions").get();
let sent = 0, skipped = 0, removed = 0, failed = 0, summaries = 0;

// Evening summary (v5.1.0): once a day from the reminder hour, members who submitted today hear how many
// members checked their photo(s). Sent-state lives in pushSummaryState/{uid} (server only), because the
// client rewrites pushSubscriptions with a fixed set of fields.
async function sendReviewSummary(uid, subscription, timeZone) {
  const hour = Number.isInteger(subscription?.reminderHour) ? subscription.reminderHour : DEFAULT_REMINDER_HOUR;
  if (localHour(timeZone, now) < hour) return false;
  const today = localDate(timeZone, now);
  const stateRef = db.collection("pushSummaryState").doc(uid);
  const state = await stateRef.get();
  if (state.exists && state.get("date") === today) return false;
  const ids = [`${uid}_${today}`, `${uid}_${today}_place`];
  const submitted = await db.collection("submissions").where(FieldPath.documentId(), "in", ids).select("ownerId").get();
  if (submitted.empty) return false;
  const votes = await db.collection("reviews").where("submissionId", "in", submitted.docs.map(item => item.id)).select("decision").get();
  if (votes.empty) return false;
  const approved = votes.docs.filter(item => item.get("decision") === "approved").length;
  await webpush.sendNotification(
    { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
    JSON.stringify(reviewSummaryMessage(subscription.language, votes.size, approved)),
    { TTL: 3 * 60 * 60, urgency: "normal" }
  );
  await stateRef.set({ date: today, votes: votes.size, sentAt: now.toISOString() });
  return true;
}

for (const item of subscriptions.docs) {
  const uid = item.id, subscription = item.data();
  try {
    const streakSnapshot = await db.collection("memberStreaks").doc(uid).get();
    const streak = streakSnapshot.exists ? streakSnapshot.data() : null;
    // The streak record holds the authoritative time zone.
    const timeZone = isValidTimeZone(streak?.timeZone) ? streak.timeZone : subscription.timeZone;
    // The app rewrites pushSubscriptions with lastSentDate "" whenever push is switched on again, so
    // the sent date is also kept server-side in pushReminderState/{uid}; a re-enable never resends today.
    const reminderStateRef = db.collection("pushReminderState").doc(uid);
    const reminderState = await reminderStateRef.get();
    const lastSentDate = [subscription.lastSentDate || "", reminderState.exists ? reminderState.get("date") || "" : ""].sort().pop();
    const due = reminderDue({ ...subscription, timeZone, lastSentDate }, streak, now);
    if (!due) {
      if (await sendReviewSummary(uid, subscription, timeZone)) summaries++; else skipped++;
      continue;
    }
    // Keyholder-only accounts can turn on push (for activity pushes) but have no daily task.
    const member = await db.collection("members").doc(uid).get();
    if (!member.exists || member.get("deleted") === true) { skipped++; continue; }
    // The streak write is best-effort on the client, so confirm against the submissions themselves
    // (either the code task or, since v4.12.0, the location task counts for the day).
    // select() keeps the photo out of the read.
    const submitted = await db.collection("submissions")
      .where(FieldPath.documentId(), "in", [`${uid}_${due.today}`, `${uid}_${due.today}_place`]).select("ownerId").limit(1).get();
    if (!submitted.empty) {
      if (await sendReviewSummary(uid, subscription, timeZone)) summaries++; else skipped++;
      continue;
    }
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify(reminderMessage(subscription.language, due.status)),
      { TTL: 3 * 60 * 60, urgency: "normal" }
    );
    await reminderStateRef.set({ date: due.today, sentAt: now.toISOString() });
    await item.ref.update({ lastSentDate: due.today });
    sent++;
  } catch (error) {
    if (error?.statusCode === 404 || error?.statusCode === 410) {
      await item.ref.delete();
      removed++;
    } else {
      failed++;
      console.error(`Reminder failed for one subscription: ${error?.statusCode || ""} ${error?.message || error}`);
    }
  }
}

console.log(JSON.stringify({ at: now.toISOString(), total: subscriptions.size, sent, summaries, skipped, removed, failed }));
