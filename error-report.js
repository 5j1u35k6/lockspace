// Catches script errors on the member pages so the nightly maintenance job can find bugs members hit
// but never report. Errors are buffered here (at most 5 different ones per page load) and app.js sends
// them to Firestore clientErrors once a member is signed in; only admins (and the job) can read them.
(() => {
  const MAX = 5;
  const seen = new Set();
  const queue = [];
  let sender = null;
  const clip = (value, size) => String(value ?? "").slice(0, size);
  const ignored = (message, source) =>
    !message
    || /^Script error\.?$/i.test(message)
    || /ResizeObserver loop/i.test(message)
    || /^(chrome|moz|safari)-extension:/i.test(source || "")
    || /(chrome|moz|safari)-extension:\/\//i.test(message);
  function add(message, source, line, column, stack) {
    message = clip(message, 300).trim();
    source = clip(source, 200);
    if (ignored(message, source) || seen.size >= MAX) return;
    const key = `${message}|${source}|${line}`;
    if (seen.has(key)) return;
    seen.add(key);
    const entry = {
      message,
      source,
      line: Number.isInteger(line) ? line : 0,
      column: Number.isInteger(column) ? column : 0,
      stack: clip(stack, 1500),
      page: clip(location.pathname + location.hash.split("?")[0], 100),
      userAgent: clip(navigator.userAgent, 200)
    };
    if (sender) sender(entry); else queue.push(entry);
  }
  window.addEventListener("error", event => {
    if (!(event instanceof ErrorEvent)) return; // resource load failures carry no message
    add(event.message, event.filename, event.lineno, event.colno, event.error?.stack);
  });
  window.addEventListener("unhandledrejection", event => {
    const reason = event.reason;
    const message = reason instanceof Error ? `${reason.name}: ${reason.message}` : `Unhandled rejection: ${clip(typeof reason === "string" ? reason : JSON.stringify(reason ?? null), 200)}`;
    add(message, "", 0, 0, reason?.stack);
  });
  window.LockspaceErrors = {
    add,
    // app.js calls this once a member is signed in; buffered errors are handed over first.
    attach(send) { sender = send; queue.splice(0).forEach(send); },
    detach() { sender = null; }
  };
})();
