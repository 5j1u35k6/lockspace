// Lockspace bottom sheets (v4.9.8): on phones every pop-up with a close button can be pulled down to close,
// like a native sheet. The pull only starts when the sheet is scrolled to its top, so scrolling the content still works.
(function () {
  "use strict";
  const CLOSE = ":is(.modal-head, .guide-head, .language-dialog-head, .proof-head, .ls-sheet-head, .push-dialog-head) > button:last-child";
  const phone = () => window.matchMedia("(max-width: 640px)").matches;
  let sheet = null, startY = 0, startX = 0, lastY = 0, lastT = 0, speed = 0, pulling = false;

  function closeButton(dialog) { return dialog.querySelector(CLOSE); }
  function reset(dialog) {
    dialog.style.transition = "transform .18s cubic-bezier(.2,.8,.2,1)";
    dialog.style.transform = "";
    setTimeout(() => { dialog.style.transition = ""; }, 200);
  }

  document.addEventListener("touchstart", event => {
    const dialog = event.target.closest?.("dialog[open]");
    if (!dialog || !phone() || !closeButton(dialog) || event.touches.length !== 1) return;
    // Pulling inside a scrolled list, a text box or a slider is that element's own gesture.
    if (event.target.closest("textarea, input[type=range], select")) return;
    let scroller = event.target;
    while (scroller && scroller !== dialog) {
      if (scroller.scrollHeight > scroller.clientHeight + 1 && scroller.scrollTop > 0 && /auto|scroll/.test(getComputedStyle(scroller).overflowY)) return;
      scroller = scroller.parentElement;
    }
    if (dialog.scrollTop > 0) return;
    sheet = dialog; pulling = false;
    startY = lastY = event.touches[0].clientY; startX = event.touches[0].clientX; lastT = event.timeStamp; speed = 0;
  }, { passive: true });

  document.addEventListener("touchmove", event => {
    if (!sheet) return;
    const y = event.touches[0].clientY, dy = y - startY;
    if (!pulling) {
      if (Math.abs(event.touches[0].clientX - startX) > Math.abs(dy) || dy < 6) { if (dy < -4 || Math.abs(event.touches[0].clientX - startX) > 10) sheet = null; return; }
      pulling = true;
    }
    const dt = Math.max(1, event.timeStamp - lastT);
    speed = (y - lastY) / dt; lastY = y; lastT = event.timeStamp;
    sheet.style.transition = "";
    sheet.style.transform = `translateY(${Math.max(0, dy)}px)`;
    if (event.cancelable) event.preventDefault();
  }, { passive: false });

  function end() {
    const dialog = sheet; sheet = null;
    if (!dialog || !pulling) return;
    pulling = false;
    const dy = lastY - startY;
    if (dy > Math.min(140, dialog.offsetHeight * 0.25) || (speed > 0.6 && dy > 30)) {
      dialog.style.transition = "transform .16s ease-in";
      dialog.style.transform = `translateY(${dialog.offsetHeight}px)`;
      setTimeout(() => {
        dialog.style.transition = ""; dialog.style.transform = "";
        const close = closeButton(dialog);
        if (close) close.click(); else dialog.close();
      }, 150);
    } else reset(dialog);
  }
  document.addEventListener("touchend", end, { passive: true });
  document.addEventListener("touchcancel", end, { passive: true });
})();
