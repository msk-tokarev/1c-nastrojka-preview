/* Progressive Enhancement: Mobile Menu + 152-FZ Single-Host Form Handler */
(function () {
  'use strict';

  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', String(!open));
      toggle.setAttribute('aria-expanded', String(!open));
    });
  }

  var forms = document.querySelectorAll('[data-lead-form]');
  forms.forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('[data-form-status]');
      if (status) status.textContent = 'Отправка заявки...';

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (data && data.ok) {
            if (status) status.textContent = data.message || 'Заявка отправлена. Отвечу в течение рабочего дня.';
            form.reset();
          } else {
            if (status) status.textContent = (data && data.error) || 'Ошибка отправки. Проверьте заполнение полей.';
          }
        })
        .catch(function () {
          if (status) status.textContent = 'Ошибка соединения. Позвоните +7 (999) 454-73-00 или напишите @KipkaevRinat.';
        });
    });
  });
})();
