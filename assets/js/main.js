/* Progressive Enhancement: Floating Glass Nav + Reactive Sheen + Accessible 152-FZ Form */
(function () {
  'use strict';

  /* 1. Responsive Mobile Navigation Drawer */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  var desktopQuery = window.matchMedia ? window.matchMedia('(min-width: 1024px)') : null;

  function setNavOpen(open) {
    if (!toggle || !nav) return;
    nav.setAttribute('data-open', String(open));
    toggle.setAttribute('aria-expanded', String(open));
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var isOpen = nav.getAttribute('data-open') === 'true';
      setNavOpen(!isOpen);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.getAttribute('data-open') === 'true') {
        setNavOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (nav.getAttribute('data-open') === 'true' && header && !header.contains(e.target)) {
        setNavOpen(false);
      }
    });

    if (desktopQuery) {
      var handleViewportChange = function (mq) {
        if (mq.matches && nav.getAttribute('data-open') === 'true') {
          setNavOpen(false);
        }
      };
      if (desktopQuery.addEventListener) {
        desktopQuery.addEventListener('change', handleViewportChange);
      }
    }
  }

  /* 2. Direct Hero CTA -> Form Contact Focus Enhancement */
  document.querySelectorAll('[data-focus-form]').forEach(function (cta) {
    cta.addEventListener('click', function (e) {
      var contactInput = document.getElementById('lead-contact');
      var formCard = document.getElementById('lead-form');
      if (!contactInput || !formCard) return;
      e.preventDefault();
      var rect = formCard.getBoundingClientRect();
      if (rect.top < 76 || rect.bottom > window.innerHeight) {
        formCard.scrollIntoView({ block: 'nearest' });
      }
      contactInput.focus({ preventScroll: true });
    });
  });

  /* 3. Pointer-Reactive Liquid Glass Specular Sheen (Opt-in, Motion & Transparency Safe) */
  var glassElements = document.querySelectorAll('[data-liquid-glass]');
  if (glassElements.length && window.matchMedia) {
    var hoverQuery = window.matchMedia('(hover: hover)');
    var motionOkQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');
    var reducedTransQuery = window.matchMedia('(prefers-reduced-transparency: reduce)');
    var sheenEnabled = false;

    var refreshSheenCapability = function () {
      sheenEnabled = hoverQuery.matches && motionOkQuery.matches && !reducedTransQuery.matches;
      glassElements.forEach(function (el) {
        if (!sheenEnabled) {
          el.removeAttribute('data-sheen-active');
          el.style.removeProperty('--sheen-x');
          el.style.removeProperty('--sheen-y');
        }
      });
    };

    refreshSheenCapability();
    [hoverQuery, motionOkQuery, reducedTransQuery].forEach(function (mq) {
      if (mq.addEventListener) mq.addEventListener('change', refreshSheenCapability);
    });

    glassElements.forEach(function (el) {
      var rafId = 0;
      el.addEventListener('pointermove', function (e) {
        if (!sheenEnabled || e.pointerType === 'touch') return;
        if (rafId) return;
        var clientX = e.clientX;
        var clientY = e.clientY;
        rafId = window.requestAnimationFrame(function () {
          rafId = 0;
          if (!sheenEnabled) return;
          var rect = el.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
          var y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
          el.style.setProperty('--sheen-x', x.toFixed(1) + '%');
          el.style.setProperty('--sheen-y', y.toFixed(1) + '%');
          el.setAttribute('data-sheen-active', 'true');
        });
      });

      el.addEventListener('pointerleave', function () {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        el.removeAttribute('data-sheen-active');
        el.style.removeProperty('--sheen-x');
        el.style.removeProperty('--sheen-y');
      });
    });
  }

  /* 4. Accessible Post-Interaction Validation + 152-FZ Single-Host Form Handler */
  var supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');
  var dirtyMap = new WeakMap();

  function linkError(el, shown) {
    var errorId = el.getAttribute('data-error');
    if (!errorId) return;
    var ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter(function (id) { return id && id !== errorId; });
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  }

  function applyValidityState(el, invalid) {
    el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
    linkError(el, invalid);
    if (!supportsUserInvalid) {
      el.classList.toggle('user-invalid-fallback', invalid);
    }
  }

  function syncField(el) {
    if (!el || !el.matches || !el.matches('input[required], textarea[required], input[data-error]')) return;
    var invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : Boolean(dirtyMap.get(el) && dirtyMap.get(el).committed && !el.validity.valid);
    applyValidityState(el, invalid);
  }

  var forms = document.querySelectorAll('[data-lead-form]');
  forms.forEach(function (form) {
    var fields = form.querySelectorAll('input[required], textarea[required], input[data-error]');
    fields.forEach(function (el) {
      el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener('blur', function (e) {
      var target = e.target;
      if (!target || !target.matches || !target.matches('input[required], textarea[required], input[data-error]')) return;
      var st = dirtyMap.get(target) || { interacted: false, committed: false };
      if (st.interacted) st.committed = true;
      dirtyMap.set(target, st);
      syncField(target);
    }, true);

    form.addEventListener('input', function (e) {
      var target = e.target;
      if (!target || !target.matches || !target.matches('input[required], textarea[required], input[data-error]')) return;
      var st = dirtyMap.get(target) || { interacted: false, committed: false };
      st.interacted = true;
      dirtyMap.set(target, st);
      syncField(target);
    });

    form.addEventListener('change', function (e) {
      var target = e.target;
      if (!target || !target.matches || !target.matches('input[required], textarea[required], input[data-error]')) return;
      dirtyMap.set(target, { interacted: true, committed: true });
      syncField(target);
    });

    form.addEventListener('invalid', function (e) {
      var target = e.target;
      if (!target) return;
      dirtyMap.set(target, { interacted: true, committed: true });
      applyValidityState(target, true);
    }, true);

    form.addEventListener('reset', function () {
      window.setTimeout(function () {
        fields.forEach(function (el) {
          dirtyMap.delete(el);
          el.classList.remove('user-invalid-fallback');
          applyValidityState(el, false);
        });
      }, 0);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('[data-form-status]');

      if (!form.checkValidity()) {
        fields.forEach(function (el) {
          dirtyMap.set(el, { interacted: true, committed: true });
          applyValidityState(el, !el.validity.valid);
        });
        var firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        if (status) {
          status.setAttribute('data-state', 'error');
          status.textContent = 'Проверьте обязательные поля формы.';
        }
        return;
      }

      if (status) {
        status.setAttribute('data-state', 'sending');
        status.textContent = 'Отправка заявки...';
      }

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data && data.ok) {
            if (status) {
              status.setAttribute('data-state', 'ok');
              status.textContent = data.message || 'Заявка принята. Отвечу в течение рабочего дня.';
            }
            form.reset();
          } else {
            if (status) {
              status.setAttribute('data-state', 'error');
              status.textContent = (data && data.error) || 'Ошибка отправки. Проверьте заполнение полей.';
            }
          }
        })
        .catch(function () {
          if (status) {
            status.setAttribute('data-state', 'error');
            status.textContent = 'Нет связи с сервером. Позвоните +7 (999) 454-73-00 или напишите @KipkaevRinat.';
          }
        });
    });
  });
})();
