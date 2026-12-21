(() => {
  "use strict";

  // Мобильное меню
  const mnav = document.querySelector(".mnav");
  if (mnav) {
    mnav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => mnav.removeAttribute("open")));
    document.addEventListener("click", (e) => {
      if (mnav.hasAttribute("open") && !mnav.contains(e.target)) mnav.removeAttribute("open");
    });
  }

  // Калькуляторы (поддерживает режимы: general, support, update, erp, migration, marking, kkt)
  document.querySelectorAll("[data-calc-widget]").forEach((calc) => {
    const RATE = 2800;
    const mode = calc.getAttribute("data-calc-mode") || "general";
    const configEl = calc.querySelector("[data-calc-config]");
    const taskEl = calc.querySelector("[data-calc-task]");
    const usersEl = calc.querySelector("[data-calc-users]");
    const extraEl = calc.querySelector("[data-calc-extra]");
    const priceEl = calc.querySelector("[data-calc-price]");
    const timeEl = calc.querySelector("[data-calc-time]");
    const rateEl = calc.querySelector("[data-calc-rate]");
    const fixBtn = calc.querySelector("[data-calc-apply]");

    const complexity = { erp: 1.6, ka: 1.35, ut: 1.15, bp: 1.0, zup: 1.1, uat: 1.25, other: 1.2 };
    const fmt = (n) => n.toLocaleString("ru-RU");

    const recalc = () => {
      const users = Math.min(Math.max(parseInt(usersEl ? usersEl.value : "5", 10) || 1, 1), 500);
      const cfg = configEl ? configEl.value : "bp";
      const task = taskEl ? taskEl.value : "dorabotka";
      const extra = extraEl ? extraEl.value : "std";
      let hours = 12;
      let term = "3–5 дней";
      let priceOverride = 0;

      if (mode === "support") {
        const baseH = extra === "sla2h" ? 20 : extra === "pack10" ? 10 : 6;
        hours = baseH + (users > 15 ? 4 : 0);
        priceOverride = hours === 10 ? 25000 : hours * 2600;
        term = "ежемесячно, SLA от 30 мин";
      } else if (mode === "update") {
        const typ = extra === "custom" ? 2.2 : extra === "nofull" ? 1.6 : 1.0;
        const gap = users; // используется как кол-во пропущенных релизов/месяцев
        hours = Math.max(2, Math.round((2 + gap * 0.6) * typ * (complexity[cfg] || 1)));
        term = hours <= 4 ? "1 день" : hours <= 12 ? "2–3 дня" : "4–7 дней";
      } else if (mode === "migration") {
        const depth = extra === "full" ? 2.2 : extra === "docs1y" ? 1.4 : 1.0;
        hours = Math.round((16 + Math.min(users * 2, 40)) * depth);
        term = hours > 45 ? "3–5 недель" : "1–2 недели";
      } else if (mode === "marking" || mode === "kkt") {
        const points = users;
        hours = mode === "kkt" ? 3 + points * 2 : 8 + points * 4;
        if (extra === "tsd") hours += 10;
        term = points > 5 ? "5–10 дней" : "1–4 дня";
      } else if (mode === "erp") {
        hours = 45 + Math.min(users * 2, 120);
        if (extra === "upp") hours += 30;
        term = users > 25 ? "2–4 месяца" : "4–8 недель";
      } else {
        switch (task) {
          case "vnedrenie": hours = 40 + Math.min(users * 3, 60); term = users > 15 ? "3–6 недель" : "2–3 недели"; break;
          case "dorabotka": hours = 15; term = "3–7 дней"; break;
          case "markirovka": hours = 20 + Math.min(users * 2, 30); term = "5–10 дней"; break;
          case "integraciya": hours = 25; term = "7–14 дней"; break;
          case "fix": hours = 8; term = "1–2 дня"; break;
          default: hours = 12; term = "3–5 дней";
        }
        hours = Math.round(hours * (complexity[cfg] || 1));
      }

      const finalPrice = priceOverride || hours * RATE;
      if (priceEl) priceEl.textContent = "от " + fmt(finalPrice) + " ₽";
      if (timeEl) timeEl.textContent = term;
      if (rateEl) rateEl.textContent = "~" + hours + " ч (" + fmt(Math.round(finalPrice / hours)) + " ₽/ч)";

      if (fixBtn) {
        fixBtn.dataset.summary = `Расчёт из калькулятора (${mode}): ${priceEl?.textContent}, срок: ${term}, объём: ~${hours} ч.`;
      }
    };

    calc.addEventListener("submit", (e) => e.preventDefault());
    calc.querySelectorAll("input, select").forEach((el) => {
      el.addEventListener("change", recalc);
      el.addEventListener("input", recalc);
    });
    if (fixBtn) {
      fixBtn.addEventListener("click", () => {
        const taskInput = document.querySelector("#contact textarea[name='task']");
        if (taskInput && fixBtn.dataset.summary) {
          taskInput.value = fixBtn.dataset.summary + (taskInput.value ? "\n" + taskInput.value : "");
        }
      });
    }
    recalc();
  });

  // 4-шаговый квиз подбора конфигурации на /konfiguracii/
  const quiz = document.getElementById("config-quiz");
  if (quiz) {
    const state = { step: 0, type: "trade", scale: "small", need: "reg", base: "none" };
    const steps = Array.from(quiz.querySelectorAll("[data-quiz-step]"));
    const dots = Array.from(quiz.querySelectorAll("[data-quiz-dot]"));
    const prevBtn = quiz.querySelector("[data-quiz-prev]");
    const resultBox = quiz.querySelector("[data-quiz-result]");
    const recTitle = quiz.querySelector("[data-quiz-rec-title]");
    const recText = quiz.querySelector("[data-quiz-rec-text]");
    const recLink = quiz.querySelector("[data-quiz-rec-link]");

    const recommend = () => {
      let rec = { name: "1С:Бухгалтерия предприятия 3.0", url: "/konfiguracii/1c-buhgalteriya/", text: "Оптимально для регламентированного учёта, налогов и отчётности без лишних контуров." };
      if (state.type === "mfg" || state.scale === "enterprise") {
        rec = { name: "1С:ERP Управление предприятием 2.5", url: "/konfiguracii/1c-erp/", text: "Для многопередельного производства, сложной себестоимости, казначейства и 30+ пользователей." };
      } else if (state.type === "transport") {
        rec = { name: "1С:Управление автотранспортом ПРОФ / КОРП", url: "/konfiguracii/1c-uat/", text: "Путевые листы, ГЛОНАСС, топливные карты, ремонты и интеграция с БП 3.0." };
      } else if (state.need === "salary") {
        rec = { name: "1С:Зарплата и управление персоналом 3.1", url: "/konfiguracii/1c-zup/", text: "Сложные системы мотивации, кадровый и воинский учёт, СЭДО и ЕФС-1." };
      } else if (state.type === "trade" && state.need === "ops") {
        rec = { name: "1С:Управление торговлей 11", url: "/konfiguracii/1c-upravlenie-torgovlej/", text: "Ордерный склад, закупки, ценообразование, обмен с маркетплейсами и сайтом." };
      } else if (state.need === "all" || state.scale === "mid") {
        rec = { name: "1С:Комплексная автоматизация 2.5", url: "/konfiguracii/1c-kompleksnaya-avtomatizaciya/", text: "Единая база торговли, лёгкого производства, зарплаты и бухгалтерии без обменов." };
      }
      if (recTitle) recTitle.textContent = rec.name;
      if (recText) recText.textContent = rec.text;
      if (recLink) {
        const base = document.documentElement.getAttribute("data-base") || "/";
        recLink.setAttribute("href", base + rec.url.replace(/^\//, ""));
      }
      const taskInput = document.querySelector("#contact textarea[name='task']");
      if (taskInput) {
        taskInput.value = `Результат квиза подбора 1С: рекомендовано «${rec.name}» (${state.type}, масштаб: ${state.scale}).`;
      }
    };

    const render = () => {
      steps.forEach((s, i) => s.classList.toggle("visually-hidden", i !== state.step));
      dots.forEach((d, i) => d.classList.toggle("is-active", i <= state.step));
      if (prevBtn) prevBtn.disabled = state.step === 0;
      if (resultBox) resultBox.classList.toggle("visually-hidden", state.step < steps.length);
      if (state.step >= steps.length) recommend();
    };

    quiz.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-key");
        const val = btn.getAttribute("data-val");
        if (key && val) state[key] = val;
        state.step = Math.min(state.step + 1, steps.length);
        render();
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        state.step = Math.max(0, state.step - 1);
        render();
      });
    }
    const resetBtn = quiz.querySelector("[data-quiz-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.step = 0;
        render();
      });
    }
    render();
  }

  // Фильтр рубрик на /blog/
  const blogFilter = document.getElementById("blog-filter");
  if (blogFilter) {
    const cards = Array.from(document.querySelectorAll("[data-blog-cat]"));
    blogFilter.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-cat") || "all";
        blogFilter.querySelectorAll("button").forEach((b) => {
          b.classList.toggle("btn--primary", b === btn);
          b.classList.toggle("btn--outline", b !== btn);
        });
        cards.forEach((c) => {
          const match = cat === "all" || c.getAttribute("data-blog-cat") === cat;
          c.classList.toggle("visually-hidden", !match);
        });
      });
    });
  }

  // Ленивый фасад карты на /kontakty/
  document.querySelectorAll("[data-load-map]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = btn.closest(".map-facade");
      const src = btn.getAttribute("data-map-src");
      if (box && src) {
        box.innerHTML = `<iframe src="${src}" title="Карта проезда: г. Омск, ул. Учебная, д. 155" loading="lazy" allowfullscreen></iframe>`;
      }
    });
  });

  // Лайтбокс сертификатов 1С
  const certDialog = document.getElementById("cert-lightbox");
  if (certDialog && typeof certDialog.showModal === "function") {
    const dImg = document.getElementById("cert-dialog-img");
    const dTitle = document.getElementById("cert-dialog-title");
    const dMeta = document.getElementById("cert-dialog-meta");
    document.querySelectorAll("[data-cert-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (dImg) {
          dImg.setAttribute("src", btn.getAttribute("data-cert-src") || "");
          dImg.setAttribute("alt", btn.getAttribute("data-cert-title") || "");
        }
        if (dTitle) dTitle.textContent = btn.getAttribute("data-cert-title") || "";
        if (dMeta) dMeta.textContent = btn.getAttribute("data-cert-meta") || "";
        certDialog.showModal();
      });
    });
    certDialog.querySelectorAll("[data-cert-close]").forEach((c) => c.addEventListener("click", () => certDialog.close()));
    certDialog.addEventListener("click", (e) => {
      if (e.target === certDialog) certDialog.close();
    });
  }

  // Формы обратной связи (ФОС) — отправка на собственный /api/lead.php (152-ФЗ, без сторонних модулей)
  document.querySelectorAll("form.form").forEach((form) => {
    form.noValidate = true;

    const ensureHidden = (name, value) => {
      let input = form.querySelector(`input[name="${name}"]`);
      if (!input) {
        input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        form.prepend(input);
      }
      input.value = value;
      return input;
    };

    ensureHidden("site_id", "1c-nastroyka-rf");
    ensureHidden("page", location.pathname || "/");
    ensureHidden("consent_version", "2026-12-07");
    ensureHidden("consent_url", "/soglasie-na-obrabotku-pdn/");
    ensureHidden("policy_url", "/politika-konfidencialnosti/");
    const renderedAtInput = ensureHidden("form_rendered_at", String(Date.now()));

    let status = form.querySelector(".form-status");
    if (!status) {
      status = document.createElement("div");
      status.className = "form-status";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      status.hidden = true;
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn && submitBtn.parentNode === form) {
        submitBtn.insertAdjacentElement("afterend", status);
      } else {
        form.append(status);
      }
    }

    const showStatus = (message, isError = false) => {
      status.hidden = false;
      status.classList.toggle("is-error", isError);
      status.textContent = message;
    };

    const params = new URLSearchParams(location.search);
    if (params.get("sent") === "1") {
      showStatus("Заявка отправлена. Отвечу в течение рабочего дня (Пн–Пт, 9:00–19:00, Омск).", false);
    } else if (params.get("error") === "1") {
      showStatus("Не удалось отправить заявку. Проверьте поля или позвоните +7 (999) 454-73-00.", true);
    }

    const isValidContact = (val) => {
      const digits = val.replace(/\D/g, "");
      const hasPhone = digits.length >= 7 && !/^(\d)\1{6,}$/.test(digits);
      const hasEmail = /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(val);
      return val.length >= 5 && (hasPhone || hasEmail);
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const fd = new FormData(form);
      if (String(fd.get("website") || "").trim() !== "") {
        showStatus("Заявка принята.", false);
        form.reset();
        renderedAtInput.value = String(Date.now());
        return;
      }

      const nameInput = form.querySelector('[name="name"]');
      const phoneInput = form.querySelector('[name="phone"], [name="contact"]');
      const consentInput = form.querySelector('input[name="consent"]');

      const nameVal = String(nameInput ? nameInput.value : "").trim();
      const contactVal = String(phoneInput ? phoneInput.value : "").trim();

      if (nameVal.length < 2) {
        showStatus("Укажите, как к вам обратиться (например, имя или должность).", true);
        if (nameInput) nameInput.focus();
        return;
      }

      if (!isValidContact(contactVal)) {
        showStatus("Укажите корректный телефон или email для ответа.", true);
        if (phoneInput) phoneInput.focus();
        return;
      }

      if (consentInput && !consentInput.checked) {
        showStatus("Для отправки заявки отметьте согласие на обработку персональных данных по 152-ФЗ.", true);
        consentInput.focus();
        return;
      }

      if (!renderedAtInput.value) {
        renderedAtInput.value = String(Date.now());
      }
      ensureHidden("page", location.pathname || "/");

      const submitBtn = form.querySelector('button[type="submit"]');
      const origText = submitBtn ? submitBtn.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Отправляем заявку…";
      }
      showStatus("Отправляем заявку…", false);

      try {
        const res = await fetch(form.getAttribute("action") || "/api/lead.php", {
          method: "POST",
          body: new FormData(form),
          headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
          credentials: "same-origin",
        });
        let data = null;
        try {
          data = await res.json();
        } catch (_) {
          data = null;
        }
        if (res.ok && data && data.ok) {
          const leadSuffix = data.lead_id ? ` Номер заявки: #${data.lead_id}.` : "";
          showStatus((data.message || "Заявка отправлена.") + leadSuffix, false);
          form.reset();
          renderedAtInput.value = String(Date.now());
          if (typeof window.ym === "function") {
            window.ym(114755573, "reachGoal", "form_submit");
          }
        } else {
          const errMsg =
            (data && data.error) ||
            "Не удалось отправить заявку. Позвоните +7 (999) 454-73-00 или напишите на 1sregion@mail.ru.";
          showStatus(errMsg, true);
        }
      } catch (_) {
        showStatus(
          "Ошибка связи с сервером. Позвоните +7 (999) 454-73-00 или напишите на 1sregion@mail.ru.",
          true
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
        }
      }
    });
  });

  // Cookie-баннер 152-ФЗ и загрузка Яндекс.Метрики строго после согласия
  const COOKIE_KEY = "cookie_consent_152fz";
  const YM_ID = 114755573;

  const loadYandexMetrika = () => {
    if (window.__ymLoaded) return;
    window.__ymLoaded = true;
    (function (m, e, t, r, i, k, a) {
      m[i] =
        m[i] ||
        function () {
          (m[i].a = m[i].a || []).push(arguments);
        };
      m[i].l = 1 * new Date();
      for (let j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, document, "script", `https://mc.yandex.ru/metrika/tag.js?id=${YM_ID}`, "ym");
    window.ym(YM_ID, "init", {
      ssr: true,
      webvisor: true,
      clickmap: true,
      ecommerce: "dataLayer",
      referrer: document.referrer,
      url: location.href,
      accurateTrackBounce: true,
      trackLinks: true,
    });
  };

  let savedConsent = null;
  try {
    savedConsent = localStorage.getItem(COOKIE_KEY);
  } catch (_) {
    savedConsent = null;
  }

  const banner = document.getElementById("cookie-banner");
  if (savedConsent === "accepted") {
    loadYandexMetrika();
    if (banner) banner.hidden = true;
  } else if (savedConsent === "declined") {
    if (banner) banner.hidden = true;
  } else if (banner) {
    banner.hidden = false;
    const acceptBtn = banner.querySelector("[data-cookie-accept]");
    const declineBtn = banner.querySelector("[data-cookie-decline]");
    if (acceptBtn) {
      acceptBtn.addEventListener("click", () => {
        try {
          localStorage.setItem(COOKIE_KEY, "accepted");
        } catch (_) {}
        banner.hidden = true;
        loadYandexMetrika();
      });
    }
    if (declineBtn) {
      declineBtn.addEventListener("click", () => {
        try {
          localStorage.setItem(COOKIE_KEY, "declined");
        } catch (_) {}
        banner.hidden = true;
      });
    }
  }
})();
