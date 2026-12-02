// Turns recent Firestore changes into activity pushes (pure, so it can be tested).
// The sender (send-events.mjs) reads what changed since the last run and passes plain objects here.
import { pushEventMessage, cleanName } from "../../push-events.js";

// Each run looks back this far before the last run's start, because createdAt values are written
// by the member's own clock. Pushes already sent are remembered (sent map) so nothing repeats.
export const OVERLAP_MS = 20 * 60 * 1000;
export const SENT_MEMORY_MS = 2 * 24 * 60 * 60 * 1000;

export function scanWindow(state, now = new Date()) {
  const cursor = Date.parse(state?.cursor || "");
  const start = Number.isFinite(cursor) ? Math.min(cursor, now.getTime()) : now.getTime();
  return { since: new Date(start - OVERLAP_MS).toISOString(), until: now.toISOString() };
}

// Keep only recent sent keys so the state document stays small.
export function pruneSent(sent, now = new Date()) {
  const keep = {};
  for (const [key, at] of Object.entries(sent || {})) {
    if (now.getTime() - Date.parse(at) < SENT_MEMORY_MS) keep[key] = at;
  }
  return keep;
}

const KEYHOLDER_PAGE = "keyholder.html";

// sources: { submissions, links, tasksCreated, tasksDone, tasksReviewed, reports, verifications }
// linksByWearer: Map wearerId -> current keyholderLinks doc (for submissions and finished tasks).
// Returns [{ key, type, recipient, messageKey, vars, url }]; the sender adds language and checks settings.
export function buildEvents(sources = {}, linksByWearer = new Map()) {
  const events = [];
  const add = event => { if (event.recipient && !events.some(item => item.key === event.key)) events.push(event); };

  for (const item of sources.submissions || []) {
    const link = linksByWearer.get(item.ownerId);
    if (!link?.keyholderId || link.keyholderId === item.ownerId) continue;
    add({ key: `sub:${item.id}`, type: "wearerSubmitted", recipient: link.keyholderId, messageKey: "wearerSubmitted",
      vars: { name: link.wearerName || item.displayName }, url: KEYHOLDER_PAGE });
  }
  for (const link of sources.links || []) {
    add({ key: `link:${link.id}:${link.createdAt}`, type: "keyholderJoined", recipient: link.wearerId || link.id, messageKey: "keyholderJoined",
      vars: { name: link.keyholderName }, url: KEYHOLDER_PAGE });
  }
  for (const task of sources.tasksCreated || []) {
    if (task.status !== "assigned") continue;
    add({ key: `task:${task.id}`, type: "keyholderTask", recipient: task.wearerId, messageKey: "keyholderTask",
      vars: { date: task.dueDate }, url: KEYHOLDER_PAGE });
  }
  for (const task of sources.tasksDone || []) {
    const link = linksByWearer.get(task.wearerId);
    // Only while the same keyholder still holds the key, and only if nobody has reviewed it yet.
    if (task.status !== "done" || link?.keyholderId !== task.keyholderId) continue;
    add({ key: `taskDone:${task.id}`, type: "taskDone", recipient: task.keyholderId, messageKey: "taskDone",
      vars: { name: link.wearerName }, url: KEYHOLDER_PAGE });
  }
  for (const task of sources.tasksReviewed || []) {
    if (task.status !== "approved" && task.status !== "rejected") continue;
    add({ key: `taskReview:${task.id}`, type: "taskReviewed", recipient: task.wearerId,
      messageKey: task.status === "approved" ? "taskApproved" : "taskRejected", vars: {}, url: KEYHOLDER_PAGE });
  }
  for (const report of sources.reports || []) {
    if (report.status !== "accepted" && report.status !== "rejected") continue;
    add({ key: `report:${report.id}:${report.status}`, type: "reportReviewed", recipient: report.reporterId,
      messageKey: report.status === "accepted" ? "reportAccepted" : "reportRejected", vars: {}, url: "./" });
  }
  for (const account of sources.verifications || []) {
    const status = account.verification?.status;
    if (status !== "approved" && status !== "rejected") continue;
    add({ key: `verify:${account.kind || "member"}:${account.id}:${status}:${account.verification.reviewedAt || ""}`, type: "verificationReviewed",
      recipient: account.id, messageKey: status === "approved" ? "verificationApproved" : "verificationRejected", vars: {},
      url: account.kind === "keyholder" ? KEYHOLDER_PAGE : "./" });
  }
  // Lock-wearing proof (lock-proof.js): an admin asks a member for one, or decides an upload.
  for (const account of sources.lockProofs || []) {
    const proof = account.lockProof || {};
    if (proof.status === "requested" && proof.requestedAt) {
      add({ key: `lockReq:${account.id}:${proof.requestedAt}`, type: "verificationReviewed", recipient: account.id,
        messageKey: "lockProofRequested", vars: {}, url: "./" });
    } else if ((proof.status === "approved" || proof.status === "rejected") && proof.reviewedAt) {
      add({ key: `lockReview:${account.id}:${proof.status}:${proof.reviewedAt}`, type: "verificationReviewed", recipient: account.id,
        messageKey: proof.status === "approved" ? "lockProofApproved" : "lockProofRejected", vars: {}, url: "./" });
    }
  }
  return events;
}

// The push payload for one event in the recipient's language. Each event gets its own tag, so it
// neither replaces the daily reminder nor another event on the lock screen.
export function eventPayload(event, language) {
  const tagId = event.key.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 100);
  return { title: "Lockspace", body: pushEventMessage(language, event.messageKey, event.vars), url: event.url, tag: `lockspace-event-${tagId}` };
}

// Whether the recipient switched this type off (memberPreferences/{uid}.pushOff).
export function eventAllowed(event, preferences) {
  const off = Array.isArray(preferences?.pushOff) ? preferences.pushOff : [];
  return !off.includes(event.type);
}

export { cleanName };
