(function () {
  var template = document.getElementById('intro-emoji');
  var player = template.content.firstElementChild.cloneNode(true);
  var stage = document.getElementById('stage');
  var page = document.querySelector('.page');
  var skip = document.querySelector('.stage__skip');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var revealed = false;
  var guard;
  var settleTimer;
  page.inert = true;

  function settle() {
    clearTimeout(settleTimer);
    document.body.classList.add('is-settled');
    if (player.pause) player.pause();
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    clearTimeout(guard);
    document.removeEventListener('visibilitychange', start);
    document.body.classList.remove('is-loading');
    document.body.classList.add('is-ready');
    page.inert = false;
    if (document.activeElement === skip) page.querySelector('a, button').focus({ preventScroll: true });
    stage.inert = true;
    stage.setAttribute('aria-hidden', 'true');
    settleTimer = setTimeout(settle, 650);
  }

  function finishNow() {
    reveal();
    settle();
  }

  function start() {
    if (revealed || document.hidden) return;
    document.removeEventListener('visibilitychange', start);
    guard = setTimeout(finishNow, 4500);
    template.replaceWith(player);
  }

  player.addEventListener('ready', function () {
    if (revealed) {
      player.pause();
      return;
    }
    clearTimeout(guard);
    guard = setTimeout(finishNow, 4500);
  });
  player.addEventListener('loop', reveal);
  player.addEventListener('complete', reveal);
  player.addEventListener('error', finishNow);
  document.getElementById('tgs-library').addEventListener('error', finishNow);
  stage.addEventListener('transitionend', function (event) {
    if (revealed && event.target === stage && event.propertyName === 'opacity') settle();
  });
  skip.addEventListener('click', finishNow);
  reduced.addEventListener('change', function (event) {
    if (event.matches) finishNow();
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) finishNow();
  });
  if (reduced.matches) finishNow();
  else if (document.hidden) document.addEventListener('visibilitychange', start);
  else start();

  /* ═══ карточки ═══ */
  var opener = null;

  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    opener = document.activeElement;
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    var x = m.querySelector('.modal__x');
    if (x) x.focus();
  }
  function closeModal() {
    var open = document.querySelectorAll('.modal:not([hidden])');
    for (var i = 0; i < open.length; i++) open[i].hidden = true;
    document.body.style.overflow = '';
    if (opener && opener.focus) opener.focus();
  }

  document.addEventListener('click', function (e) {
    var op = e.target.closest('[data-open]');
    if (op) { openModal(op.dataset.open); return; }
    if (e.target.closest('[data-close]')) { closeModal(); return; }

    var btn = e.target.closest('[data-copy]');
    if (!btn) return;

    var node = document.getElementById(btn.dataset.copy);
    var label = btn.querySelector('span');
    var icon = btn.querySelector('use');
    var was = label.textContent;

    copy(node.textContent.trim()).then(function (ok) {
      if (ok) {
        label.textContent = 'скопировано';
        icon.setAttribute('href', '#i-check');
        btn.classList.add('is-done');
      } else {
        // Встроенные браузеры соцсетей копирование иногда запрещают вовсе.
        // Молча ничего не делать нельзя — выделяем текст, чтобы человек
        // взял его сам долгим нажатием.
        label.textContent = 'выдели и скопируй';
        btn.classList.add('is-failed');
        var r = document.createRange();
        r.selectNodeContents(node);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
      }
      setTimeout(function () {
        label.textContent = was;
        icon.setAttribute('href', '#i-copy');
        btn.classList.remove('is-done', 'is-failed');
      }, ok ? 1600 : 3000);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  /* Clipboard API живёт только в защищённом контексте, а встроенные
     браузеры соцсетей его порой и вовсе не дают — отсюда запасной путь
     через временное поле и execCommand. */
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; },
                                                      function () { return legacy(text); });
    }
    return Promise.resolve(legacy(text));
  }
  function legacy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
})();
