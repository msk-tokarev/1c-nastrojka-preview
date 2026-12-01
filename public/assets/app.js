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

  // Формы обратной связи (ФОС) — отправка через mailto: (без сторонних серверов)
  document.querySelectorAll("form.form").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let status = form.querySelector(".form-status");
      if (!status) {
        status = document.createElement("div");
        status.className = "form-status";
        status.setAttribute("role", "status");
        form.append(status);
      }

      const fd = new FormData(form);
      // Ловушка для ботов (honeypot)
      if (String(fd.get("website") || "").trim()) {
        status.classList.remove("is-error");
        status.textContent = "Спасибо! Заявка принята.";
        form.reset();
        return;
      }

      const to = (form.getAttribute("data-mailto") || "1sregion@mail.ru").trim();
      const name = String(fd.get("name") || "").trim();
      const phone = String(fd.get("phone") || "").trim();
      const company = String(fd.get("company") || "").trim();
      const task = String(fd.get("task") || "").trim();

      const subject = "Заявка с сайта 1с-настройка.рф";
      const lines = [
        `Как обратиться: ${name}`,
        `Телефон: ${phone}`,
        `Компания / конфигурация 1С: ${company || "—"}`,
        "",
        "Описание задачи:",
        task || "—",
        "",
        `Страница: ${location.href}`,
      ];
      const bodyText = lines.join("\r\n");
      const mailtoHref = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;

      status.classList.remove("is-error");
      status.innerHTML = "";

      const msg = document.createElement("span");
      msg.textContent = `Открыт ваш почтовый клиент с готовой заявкой на ${to} — просто нажмите «Отправить». `;
      status.append(msg);

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "form-status__copy";
      copyBtn.textContent = "Скопировать текст заявки";
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(lines.join("\n"));
          copyBtn.textContent = "Скопировано!";
        } catch (_) {
          copyBtn.textContent = "Не удалось скопировать";
        }
      });
      status.append(copyBtn);

      if (typeof window.ym === "function") window.ym(114755573, "reachGoal", "form_submit");
      window.location.href = mailtoHref;
    });
  });
})();
