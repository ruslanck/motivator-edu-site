/* ==========================================================================
   Motivator Global Education — интерактивность сайта
   Без внешних библиотек. Каждый блок изолирован и не ломает страницу,
   если его элемента на ней нет.
   ========================================================================== */
(function () {
  "use strict";

  var config = window.MOTIVATOR_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function normalizePhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.indexOf("8") === 0) digits = "7" + digits.slice(1);
    if (digits.length === 10 && digits.indexOf("9") === 0) digits = "7" + digits;
    return digits;
  }

  function formatPhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.indexOf("8") === 0) digits = "7" + digits.slice(1);
    if (digits && digits.indexOf("7") !== 0) digits = "7" + digits;
    digits = digits.slice(0, 11);

    var out = "";
    if (digits.length > 0) out += "+7";
    if (digits.length > 1) out += " (" + digits.slice(1, 4);
    if (digits.length >= 4) out += ")";
    if (digits.length > 4) out += " " + digits.slice(4, 7);
    if (digits.length > 7) out += "-" + digits.slice(7, 9);
    if (digits.length > 9) out += "-" + digits.slice(9, 11);
    return out;
  }

  /* ------------------------------------------------------------------
     Год в подвале
  ------------------------------------------------------------------ */
  function initYear() {
    $$("[data-current-year]").forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ------------------------------------------------------------------
     Шапка: тень при прокрутке
  ------------------------------------------------------------------ */
  function initHeader() {
    var header = $("#header");
    if (!header) return;

    var update = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ------------------------------------------------------------------
     Мобильное меню
  ------------------------------------------------------------------ */
  function initMenu() {
    var burger = $("#burger");
    var nav = $("#nav");
    var backdrop = $("#menu-backdrop");
    if (!burger || !nav) return;

    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
      document.body.classList.toggle("menu-open", open);
      if (backdrop) backdrop.classList.toggle("is-visible", open);
    };

    burger.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });

    if (backdrop) {
      backdrop.addEventListener("click", function () { setOpen(false); });
    }

    $$("a", nav).forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.innerWidth <= 1220) setOpen(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        burger.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1220 && nav.classList.contains("is-open")) setOpen(false);
    });
  }

  /* ------------------------------------------------------------------
     Появление блоков при прокрутке
  ------------------------------------------------------------------ */
  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) return;

    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    items.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------
     Анимированные счётчики
  ------------------------------------------------------------------ */
  function initCounters() {
    var counters = $$(".count[data-count]");
    if (!counters.length) return;

    var run = function (el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var suffix = el.getAttribute("data-suffix") || "";
      if (isNaN(target)) return;
      if (reduceMotion) {
        el.textContent = String(target) + suffix;
        return;
      }
      var duration = 1500;
      var start = null;
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        el.textContent = String(target) + suffix;
      };
      var step = function (timestamp) {
        if (done) return;
        if (start === null) start = timestamp;
        var progress = Math.min(Math.max((timestamp - start) / duration, 0), 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased)) + suffix;
        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      window.requestAnimationFrame(step);
      // Страховка: если браузер приостановил анимацию (фоновая вкладка, экономия заряда),
      // счётчик всё равно покажет итоговое значение.
      window.setTimeout(finish, duration + 500);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(run);
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          run(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------
     FAQ-аккордеон
  ------------------------------------------------------------------ */
  function initFaq() {
    $$("[data-faq]").forEach(function (faq) {
      var items = $$(".faq__item", faq);
      items.forEach(function (item) {
        var button = $(".faq__q", item);
        if (!button) return;
        button.addEventListener("click", function () {
          var isOpen = item.classList.contains("is-open");
          items.forEach(function (other) {
            other.classList.remove("is-open");
            var otherBtn = $(".faq__q", other);
            if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
          });
          if (!isOpen) {
            item.classList.add("is-open");
            button.setAttribute("aria-expanded", "true");
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------
     Фильтр университетов по уровням
  ------------------------------------------------------------------ */
  function initFilters() {
    var buttons = $$(".filter-btn[data-filter]");
    var cards = $$(".uni-card[data-levels]");
    var counter = $("[data-filter-count]");
    if (!buttons.length || !cards.length) return;

    var apply = function (filter) {
      var visible = 0;
      cards.forEach(function (card) {
        var levels = (card.getAttribute("data-levels") || "").split(/\s+/);
        var show = filter === "all" || levels.indexOf(filter) !== -1;
        card.hidden = !show;
        if (show) visible += 1;
      });
      buttons.forEach(function (btn) {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-filter") === filter ? "true" : "false");
      });
      if (counter) {
        var word = visible === 1 ? "университет" : (visible >= 2 && visible <= 4 ? "университета" : "университетов");
        counter.textContent = "Показано " + visible + " " + word;
      }
    };

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        apply(btn.getAttribute("data-filter") || "all");
      });
    });

    apply("all");
  }

  /* ------------------------------------------------------------------
     Лайтбокс галереи
  ------------------------------------------------------------------ */
  function initLightbox() {
    var lightbox = $("#lightbox");
    var items = $$(".gallery__item");
    if (!lightbox || !items.length) return;

    var imgEl = $(".lightbox__img", lightbox);
    var captionEl = $("[data-lb-caption]", lightbox);
    var counterEl = $("[data-lb-counter]", lightbox);
    var current = 0;
    var lastFocused = null;

    var render = function (index) {
      current = (index + items.length) % items.length;
      var item = items[current];
      var thumb = $("img", item);
      var full = item.getAttribute("data-full") || (thumb ? thumb.getAttribute("src") : "");
      imgEl.setAttribute("src", full);
      imgEl.setAttribute("alt", thumb ? thumb.getAttribute("alt") || "" : "");
      if (captionEl) captionEl.textContent = item.getAttribute("data-caption") || "";
      if (counterEl) counterEl.textContent = (current + 1) + " / " + items.length;
    };

    var open = function (index) {
      lastFocused = document.activeElement;
      render(index);
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      var closeBtn = $("[data-lb-close]", lightbox);
      if (closeBtn) closeBtn.focus();
    };

    var close = function () {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    };

    items.forEach(function (item, index) {
      item.addEventListener("click", function () { open(index); });
    });

    $("[data-lb-close]", lightbox).addEventListener("click", close);
    $("[data-lb-prev]", lightbox).addEventListener("click", function () { render(current - 1); });
    $("[data-lb-next]", lightbox).addEventListener("click", function () { render(current + 1); });

    lightbox.addEventListener("click", function (event) {
      if (event.target === lightbox) close();
    });

    document.addEventListener("keydown", function (event) {
      if (!lightbox.classList.contains("is-open")) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") render(current - 1);
      if (event.key === "ArrowRight") render(current + 1);
    });
  }

  /* ------------------------------------------------------------------
     Модальное окно
  ------------------------------------------------------------------ */
  function initModal() {
    var modal = $("#consult-modal");
    if (!modal) return;

    var dialog = $(".modal__dialog", modal);
    var lastFocused = null;

    var open = function (trigger) {
      lastFocused = trigger || document.activeElement;
      var form = $("form[data-lead-form]", modal);
      if (form) {
        var interest = trigger && trigger.getAttribute("data-interest");
        var direction = trigger && trigger.getAttribute("data-direction");
        var comment = trigger && trigger.getAttribute("data-comment");
        var interestField = $('input[name="interest"]', form);
        var note = $("[data-form-interest]", form);
        var noteText = $("[data-form-interest-text]", form);

        if (form.dataset.submitted === "1") resetForm(form);

        if (interest) {
          if (interestField) interestField.value = interest;
          if (note && noteText) {
            noteText.textContent = interest;
            note.classList.add("is-visible");
          }
          var dirSelect = $('select[name="direction"]', form);
          if (dirSelect && !dirSelect.value && /Китай|университет|университет/i.test(interest)) dirSelect.value = "Китай";
        } else {
          if (interestField) interestField.value = "";
          if (note) note.classList.remove("is-visible");
        }

        if (direction) {
          var select = $('select[name="direction"]', form);
          if (select) select.value = direction;
        }

        if (comment) {
          var textarea = $('textarea[name="comment"]', form);
          if (textarea) textarea.value = comment;
        }
      }

      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");

      window.setTimeout(function () {
        var firstField = $(".form__fields input:not([type=hidden]):not([disabled]), .form__fields select, .form__fields textarea", modal);
        if (firstField) firstField.focus();
      }, 120);
    };

    var close = function () {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    };

    document.addEventListener("click", function (event) {
      var opener = event.target.closest ? event.target.closest("[data-open-modal]") : null;
      if (opener) {
        event.preventDefault();
        open(opener);
        return;
      }
      var closer = event.target.closest ? event.target.closest("[data-close-modal]") : null;
      if (closer && modal.classList.contains("is-open")) {
        event.preventDefault();
        close();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (!modal.classList.contains("is-open")) return;

      if (event.key === "Escape") {
        close();
        return;
      }

      if (event.key === "Tab" && dialog) {
        var focusable = $$('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])', dialog)
          .filter(function (el) { return el.offsetParent !== null; });
        if (!focusable.length) return;
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ------------------------------------------------------------------
     Формы заявок
  ------------------------------------------------------------------ */
  function resetForm(form) {
    form.reset();
    delete form.dataset.submitted;
    var fields = $("[data-form-fields]", form);
    var success = $("[data-form-success]", form);
    if (fields) fields.hidden = false;
    if (success) {
      success.hidden = true;
      success.innerHTML = "";
    }
    $$(".is-invalid", form).forEach(function (el) { el.classList.remove("is-invalid"); });
    var error = $("[data-form-error]", form);
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
    var note = $("[data-form-interest]", form);
    if (note) note.classList.remove("is-visible");
  }

  function setFieldInvalid(field, invalid) {
    if (!field) return;
    field.classList.toggle("is-invalid", invalid);
    if (invalid) {
      field.setAttribute("aria-invalid", "true");
    } else {
      field.removeAttribute("aria-invalid");
    }
  }

  function buildSummary(lead) {
    var lines = [
      "Заявка с сайта Motivator Global Education",
      "Имя: " + lead.name,
      "Телефон: " + lead.phone
    ];
    if (lead.interest) lines.push("Интерес: " + lead.interest);
    if (lead.direction) lines.push("Направление: " + lead.direction);
    if (lead.comment) lines.push("Комментарий: " + lead.comment);
    if (lead.source) lines.push("Источник: " + lead.source);
    return lines.join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "-1000px";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function showSuccess(form, lead, sent) {
    var fields = $("[data-form-fields]", form);
    var success = $("[data-form-success]", form);
    if (!fields || !success) return;

    var summary = buildSummary(lead);
    var mailSubject = encodeURIComponent("Заявка с сайта Motivator Global Education");
    var mailBody = encodeURIComponent(summary);
    var mailto = "mailto:" + (config.email || "motivator-edu@yandex.ru") + "?subject=" + mailSubject + "&body=" + mailBody;
    var telegram = config.telegram || "https://t.me/motivator_global_education";

    var html = "";
    html += '<span class="form-success__icon"><svg class="icon"><use href="#i-check"/></svg></span>';

    if (sent) {
      html += '<h3>Спасибо! Заявка отправлена</h3>';
      html += '<p>Мы свяжемся с вами в рабочее время (Пн–Сб, 10:00–20:00). Если вопрос срочный — напишите нам в Telegram.</p>';
      html += '<div class="form-success__actions">';
      html += '<a class="btn btn--primary" href="' + telegram + '" target="_blank" rel="noopener">Написать в Telegram</a>';
      html += '<button class="btn btn--outline" type="button" data-form-again>Отправить ещё одну заявку</button>';
      html += "</div>";
    } else {
      html += '<h3>Спасибо! Заявка сформирована</h3>';
      html += '<p>Сайт пока работает без подключённой CRM, поэтому заявка не ушла автоматически. Отправьте её в один клик — текст уже готов:</p>';
      html += '<p class="form-success__summary">' + summary.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>") + "</p>";
      html += '<div class="form-success__actions">';
      html += '<button class="btn btn--primary" type="button" data-form-copy>Скопировать текст</button>';
      html += '<a class="btn btn--outline" href="' + telegram + '" target="_blank" rel="noopener">Открыть Telegram</a>';
      html += '<a class="btn btn--outline" href="' + mailto + '">Отправить на почту</a>';
      html += "</div>";
      html += '<p class="form-success__copy" data-form-copy-status role="status"></p>';
    }

    success.innerHTML = html;
    fields.hidden = true;
    success.hidden = false;
    form.dataset.submitted = "1";

    var copyBtn = $("[data-form-copy]", success);
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyText(summary).then(function (ok) {
          var status = $("[data-form-copy-status]", success);
          if (status) status.textContent = ok ? "Текст заявки скопирован — вставьте его в чат Telegram или письмо." : "Не удалось скопировать автоматически. Выделите текст заявки выше и скопируйте вручную.";
        });
      });
    }

    var againBtn = $("[data-form-again]", success);
    if (againBtn) {
      againBtn.addEventListener("click", function () { resetForm(form); });
    }

    var focusTarget = success.querySelector("h3");
    if (focusTarget) {
      focusTarget.setAttribute("tabindex", "-1");
      focusTarget.focus();
    }
  }

  function handleForm(form) {
    var errorBox = $("[data-form-error]", form);

    var showError = function (message) {
      if (!errorBox) return;
      errorBox.textContent = message;
      errorBox.hidden = false;
    };

    // Маска и валидация телефона
    var phoneInput = $('input[type="tel"]', form);
    if (phoneInput) {
      phoneInput.addEventListener("input", function () {
        if (phoneInput.value.replace(/\D/g, "").length >= 1) {
          phoneInput.value = formatPhone(phoneInput.value);
        }
        setFieldInvalid(phoneInput, false);
      });
      phoneInput.addEventListener("focus", function () {
        if (!phoneInput.value) phoneInput.value = "+7";
      });
      phoneInput.addEventListener("blur", function () {
        if (phoneInput.value.replace(/\D/g, "").length <= 1) phoneInput.value = "";
      });
    }

    $$("input, select, textarea", form).forEach(function (field) {
      field.addEventListener("input", function () {
        if (field.name === "consent") {
          var check = field.closest(".check");
          if (check) check.classList.remove("is-invalid");
          return;
        }
        setFieldInvalid(field, false);
      });
      field.addEventListener("change", function () {
        if (field.name === "consent") {
          var check = field.closest(".check");
          if (check) check.classList.remove("is-invalid");
        }
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (form.dataset.sending === "1") return;

      var nameInput = $('input[name="name"]', form);
      var directionSelect = $('select[name="direction"]', form);
      var commentInput = $('textarea[name="comment"]', form);
      var consentInput = $('input[name="consent"]', form);
      var interestInput = $('input[name="interest"]', form);
      var sourceInput = $('input[name="source"]', form);

      var problems = [];
      var nameValue = nameInput ? nameInput.value.trim() : "";
      var phoneValue = phoneInput ? phoneInput.value.trim() : "";
      var digits = normalizePhone(phoneValue);

      var nameBad = nameValue.length < 2;
      setFieldInvalid(nameInput, nameBad);
      if (nameBad) problems.push("Укажите имя");

      var phoneBad = digits.length !== 11 || digits.indexOf("7") !== 0;
      setFieldInvalid(phoneInput, phoneBad);
      if (phoneBad) problems.push("Укажите телефон в формате +7 (999) 123-45-67");

      var consentBad = !(consentInput && consentInput.checked);
      if (consentBad) {
        var check = consentInput ? consentInput.closest(".check") : null;
        if (check) check.classList.add("is-invalid");
        problems.push("Подтвердите согласие на обработку персональных данных");
      }

      if (problems.length) {
        showError(problems.join(". ") + ".");
        if (nameBad && nameInput) nameInput.focus();
        else if (phoneBad && phoneInput) phoneInput.focus();
        else if (consentBad && consentInput) consentInput.focus();
        return;
      }

      if (errorBox) {
        errorBox.hidden = true;
        errorBox.textContent = "";
      }

      var lead = {
        name: nameValue,
        phone: formatPhone(digits),
        direction: directionSelect ? directionSelect.value : "",
        comment: commentInput ? commentInput.value.trim() : "",
        interest: interestInput ? interestInput.value.trim() : "",
        source: sourceInput ? sourceInput.value : "",
        page: window.location.pathname.split("/").pop() || "index.html",
        createdAt: new Date().toISOString()
      };

      var submitBtn = $('button[type="submit"]', form);
      var finish = function (sent, errorMessage) {
        form.dataset.sending = "0";
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Отправить заявку";
        }
        if (errorMessage) {
          showError(errorMessage);
          return;
        }
        showSuccess(form, lead, sent);
      };

      if (config.leadEndpoint) {
        form.dataset.sending = "1";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Отправляем…";
        }
        fetch(config.leadEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(lead)
        }).then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          finish(true);
        }).catch(function () {
          finish(false, "Не удалось отправить заявку автоматически. Попробуйте ещё раз или напишите нам в Telegram.");
        });
      } else {
        finish(false);
      }
    });
  }

  function initForms() {
    $$("form[data-lead-form]").forEach(handleForm);
  }

  /* ------------------------------------------------------------------
     Запуск
  ------------------------------------------------------------------ */
  function init() {
    initYear();
    initHeader();
    initMenu();
    initReveal();
    initCounters();
    initFaq();
    initFilters();
    initLightbox();
    initModal();
    initForms();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Небольшой публичный API для страницы English Test
  window.MotivatorUI = {
    openConsult: function (options) {
      options = options || {};
      var fake = document.createElement("button");
      fake.type = "button";
      fake.style.display = "none";
      fake.setAttribute("data-open-modal", "");
      if (options.interest) fake.setAttribute("data-interest", options.interest);
      if (options.direction) fake.setAttribute("data-direction", options.direction);
      if (options.comment) fake.setAttribute("data-comment", options.comment);
      document.body.appendChild(fake);
      fake.click();
      document.body.removeChild(fake);
    }
  };
})();
