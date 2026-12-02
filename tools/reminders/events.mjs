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

// Admin pushes (v4.9.0): something new is waiting in the admin console. Sent to every admin
// device in adminPushSubscriptions/{adminUid}; the admin console is Traditional Chinese only.
// The text still avoids device wording because it shows on the lock screen.
export const ADMIN_MESSAGES = {
  ageCheck: "待審：{name} 送出了年齡查驗。",
  lockProof: "待審：{name} 送出了會員驗證照片。",
  report: "待處理：有一筆新的檢舉。",
  feedback: "待回覆：{name} 送出了問題回饋。",
  idea: "待審：{name} 提出了任務點子。",
  accountDeleted: "{name} 刪除了自己的帳號。"
};

// sources: { ageChecks, lockProofs, reports, feedback, ideas, deletions } (plain objects with id).
export function buildAdminEvents(sources = {}, adminIds = []) {
  const items = [];
  const push = (key, messageKey, name) => items.push({ key, messageKey, vars: { name } });
  for (const account of sources.ageChecks || []) {
    if (account.verification?.status !== "pending" || !account.verification?.submittedAt) continue;
    push(`age:${account.id}:${account.verification.submittedAt}`, "ageCheck", account.profile?.displayName || account.displayName || account.username);
  }
  for (const member of sources.lockProofs || []) {
    if (member.lockProof?.status !== "pending" || !member.lockProof?.submittedAt) continue;
    push(`lock:${member.id}:${member.lockProof.submittedAt}`, "lockProof", member.profile?.displayName || member.username);
  }
  for (const report of sources.reports || []) {
    if (report.status && report.status !== "open") continue;
    push(`report:${report.id}`, "report", "");
  }
  for (const item of sources.feedback || []) push(`feedback:${item.id}`, "feedback", item.displayName || item.username);
  for (const idea of sources.ideas || []) {
    if (idea.status && idea.status !== "pending") continue;
    push(`idea:${idea.id}`, "idea", idea.displayName);
  }
  for (const member of sources.deletions || []) {
    if (member.deactivation?.method !== "self-delete") continue;
    push(`deleted:${member.id}:${member.deletedAt}`, "accountDeleted", member.username);
  }
  const events = [];
  for (const item of items) for (const adminId of adminIds) {
    events.push({ ...item, key: `admin:${adminId}:${item.key}`, type: "admin", recipient: adminId, channel: "admin", url: "admin.html" });
  }
  return events;
}

export function adminPayload(event) {
  const body = ADMIN_MESSAGES[event.messageKey].replaceAll("{name}", cleanName(event.vars?.name || "會員"));
  const tagId = event.key.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 100);
  return { title: "Lockspace 後台", body, url: event.url, tag: `lockspace-admin-${tagId}` };
}
