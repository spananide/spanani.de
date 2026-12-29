(function () {
  'use strict';

  var toastTimer = null;

  function ensureToast() {
    var toast = document.getElementById('toast');
    if (toast) return toast;
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.id = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
    return toast;
  }

  function showToast(message) {
    var toast = ensureToast();
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('show');
    }, 2600);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(ta);
      if (ok) resolve();
      else reject(new Error('copy-failed'));
    });
  }

  function markCopied(el) {
    if (el.tagName !== 'BUTTON' || el.classList.contains('is-copied')) return;
    var labelEl = el.querySelector('[data-copy-label]');
    var target = labelEl || (el.children.length === 0 ? el : null);
    el.classList.add('is-copied');
    if (target) {
      var prev = target.textContent;
      target.textContent = 'Copied';
      setTimeout(function () {
        el.classList.remove('is-copied');
        target.textContent = prev;
      }, 1800);
    } else {
      setTimeout(function () {
        el.classList.remove('is-copied');
      }, 1800);
    }
  }

  function selectFallback(trigger, value) {
    var scope = trigger.closest('.actions, .tool-out, .ts-row, .perm-invite-wrap, .perm-hero') || document;
    var target = scope.querySelector('[data-copy-target]');
    if (target && window.getSelection) {
      var range = document.createRange();
      range.selectNodeContents(target);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      showToast('Couldn\'t copy automatically. ' + value + ' is selected, copy it from there.');
    } else {
      showToast('Couldn\'t copy automatically. The text is: ' + value);
    }
  }

  function initCopyButtons() {
    document.addEventListener('click', function (event) {
      var trigger = event.target.closest ? event.target.closest('[data-copy]') : null;
      if (!trigger) return;
      event.preventDefault();
      var value = trigger.getAttribute('data-copy');
      if (value === null) return;
      var msg = trigger.getAttribute('data-copy-message');
      if (!msg) msg = value.length > 60 ? 'Copied' : 'Copied ' + value;
      copyText(value).then(
        function () {
          showToast(msg);
          markCopied(trigger);
        },
        function () {
          selectFallback(trigger, value);
        }
      );
    });
  }

  function initFitNumbers() {
    var els = document.querySelectorAll('[data-fit-number]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        var isField = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA';
        var lastVal = null;

        function sync(animate) {
          var raw = isField ? el.value : el.textContent;
          var text = (raw || '').trim();
          var n = Math.max(1, text.length);
          el.style.setProperty('--n', String(n));
          if (animate && lastVal !== null && text !== lastVal) {
            el.classList.remove('is-pop');
            requestAnimationFrame(function () {
              el.classList.add('is-pop');
            });
          }
          lastVal = text;
        }

        sync(false);

        if (isField) {
          el.addEventListener('input', function () { sync(true); });
          el.addEventListener('fitnumber', function () { sync(true); });
        } else if (typeof MutationObserver === 'function') {
          var obs = new MutationObserver(function () { sync(true); });
          obs.observe(el, { childList: true, characterData: true, subtree: true });
        }
      })(els[i]);
    }
  }

  function initMirrors() {
    var els = document.querySelectorAll('[data-mirror]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        var sel = el.getAttribute('data-mirror');
        var src = sel ? document.querySelector(sel) : null;
        if (!src) return;

        function sync() {
          el.textContent = src.textContent;
        }

        sync();

        if (typeof MutationObserver === 'function') {
          var obs = new MutationObserver(sync);
          obs.observe(src, { childList: true, characterData: true, subtree: true });
        }
      })(els[i]);
    }
  }

  function init() {
    ensureToast();
    initCopyButtons();
    initFitNumbers();
    initMirrors();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.spananiSite = { showToast: showToast, copyText: copyText };
})();
