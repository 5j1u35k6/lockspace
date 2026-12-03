// Lockspace scroll lock: while a pop-up (any <dialog>, or the open account menu) is showing, the page behind it must not scroll.
// `overflow: hidden` alone is ignored by iOS Safari (also as a home-screen app), so the body is pinned with position: fixed
// at the current offset and put back exactly where it was when the last pop-up closes.
(function () {
  "use strict";
  // The onboarding tour scrolls the page to each step, so it is not a pop-up for this purpose.
  const POPUPS = "dialog[open], details.account-menu[open]";
  let locked = false;
  let savedY = 0;
  let savedStyle = "";

  function lock() {
    const body = document.body;
    savedY = window.scrollY || document.documentElement.scrollTop || 0;
    savedStyle = body.getAttribute("style") || "";
    const gap = window.innerWidth - document.documentElement.clientWidth;
    body.style.position = "fixed";
    body.style.top = `-${savedY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    document.documentElement.classList.add("scroll-locked");
    locked = true;
  }

  function unlock() {
    const body = document.body;
    if (savedStyle) body.setAttribute("style", savedStyle); else body.removeAttribute("style");
    document.documentElement.classList.remove("scroll-locked");
    locked = false;
    // Jump straight back; html has scroll-behavior: smooth, which would otherwise animate from the top.
    const html = document.documentElement;
    const behavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, savedY);
    html.style.scrollBehavior = behavior;
  }

  function sync() {
    if (!document.body) return;
    const shouldLock = !!document.querySelector(POPUPS);
    if (shouldLock && !locked) lock();
    else if (!shouldLock && locked) unlock();
  }

  function start() {
    sync();
    new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    // Pressing Escape or a dialog closing itself fires "close"; the observer also sees it, this is just a safety net.
    document.addEventListener("close", sync, true);
    document.addEventListener("toggle", sync, true);
    // Tapping the dimmed area above a bottom sheet closes it, through its own close button so the page can tidy up.
    // Only sheets marked data-light-dismiss (nothing typed in them can be lost).
    document.addEventListener("click", event => {
      const dialog = event.target;
      if (!(dialog instanceof HTMLDialogElement) || !dialog.open || !dialog.hasAttribute("data-light-dismiss")) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientY >= box.top && event.clientY <= box.bottom && event.clientX >= box.left && event.clientX <= box.right) return;
      const close = dialog.querySelector(":is(.modal-head, .guide-head, .language-dialog-head) > .button:last-child");
      if (close) close.click(); else dialog.close();
    });
  }

  window.LockspaceScrollLock = { sync, isLocked: () => locked };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
