(() => {
  const status = document.getElementById('adminLoginStatus');
  const reload = document.getElementById('reloadLogin');
  reload.addEventListener('click', () => location.reload());
  const form = document.getElementById('loginForm');
  const button = form.querySelector('button[type=submit]');
  let queued = false;
  function queueLogin(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    queued = true;
    button.disabled = true;
    status.textContent = '正在連線…';
  }
  form.addEventListener('submit', queueLogin, true);
  button.disabled = false;
  const timer = setTimeout(() => { status.textContent = '連線較慢，登入功能尚未準備好。請重新載入再試。'; reload.classList.remove('hidden'); }, 12000);
  window.addEventListener('lockspace-admin-ready', event => {
    clearTimeout(timer);
    if (event.detail?.failed) { status.textContent = '無法準備登入，請重新載入再試。'; reload.classList.remove('hidden'); return; }
    status.textContent = '';
    form.removeEventListener('submit', queueLogin, true);
    button.disabled = false; button.textContent = '登入';
    if (queued) form.requestSubmit();
  }, { once: true });
})();
