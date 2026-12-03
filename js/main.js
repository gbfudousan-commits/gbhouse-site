(function () {
  "use strict";

  /* ---- Mobile nav toggle ---- */
  var header = document.querySelector(".site-header");
  var navToggle = document.querySelector(".nav-toggle");
  if (navToggle && header) {
    navToggle.addEventListener("click", function () {
      header.classList.toggle("open");
      navToggle.setAttribute(
        "aria-expanded",
        header.classList.contains("open") ? "true" : "false"
      );
    });
    header.querySelectorAll(".main-nav a").forEach(function (a) {
      a.addEventListener("click", function () {
        header.classList.remove("open");
      });
    });
  }

  /* ---- Language switch (persists via localStorage) ---- */
  var LANG_KEY = "gb-house-lang";

  function applyLang(lang) {
    document.documentElement.setAttribute("lang", lang === "ja" ? "ja" : "zh-Hant");
    document.querySelectorAll(".lang-switch button").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.lang === lang);
      btn.setAttribute("aria-pressed", btn.dataset.lang === lang ? "true" : "false");
    });
    swapAttrs(lang);
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }

  /* Swap non-span content (title, meta description, alt, aria-label,
     placeholder, <option> text) between zh (original) and ja. Originals are
     cached on first run; option `value`s are never changed. */
  function swapAttrs(lang) {
    var ja = lang === "ja";
    var t = document.querySelector("title[data-ja-text]");
    if (t) {
      if (!t.dataset.zhText) t.dataset.zhText = t.textContent;
      document.title = ja ? t.dataset.jaText : t.dataset.zhText;
    }
    ["alt", "aria-label", "placeholder", "content"].forEach(function (a) {
      var key = "data-ja-" + a;
      document.querySelectorAll("[" + key + "]").forEach(function (el) {
        var zhKey = "data-zh-" + a;
        if (!el.hasAttribute(zhKey)) el.setAttribute(zhKey, el.getAttribute(a) || "");
        el.setAttribute(a, ja ? el.getAttribute(key) : el.getAttribute(zhKey));
      });
    });
    document.querySelectorAll("option[data-ja-text]").forEach(function (o) {
      if (!o.dataset.zhText) o.dataset.zhText = o.textContent;
      o.textContent = ja ? o.dataset.jaText : o.dataset.zhText;
    });
    /* at home / HOME'S links: Chinese (Google-translated) pages in zh mode,
       the original Japanese pages in ja mode. */
    document.querySelectorAll('a[href*=".translate.goog"], a[data-zh-href]').forEach(function (a) {
      if (!a.dataset.zhHref) a.dataset.zhHref = a.getAttribute("href");
      if (!ja) { a.setAttribute("href", a.dataset.zhHref); return; }
      try {
        var u = new URL(a.dataset.zhHref);
        var host = u.hostname.replace(/\.translate\.goog$/, "").replace(/-/g, ".");
        var keep = [];
        u.searchParams.forEach(function (v, k) { if (k.indexOf("_x_tr_") !== 0) keep.push(k + "=" + encodeURIComponent(v)); });
        a.setAttribute("href", "https://" + host + u.pathname + (keep.length ? "?" + keep.join("&") : ""));
      } catch (e) {}
    });
  }

  function initLang() {
    var saved = "zh";
    try { saved = localStorage.getItem(LANG_KEY) || "zh"; } catch (e) {}
    applyLang(saved);
    document.querySelectorAll(".lang-switch button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.dataset.lang);
      });
    });
  }
  initLang();

  /* ---- Contact form: topic-dependent fields (real estate / car rental / charter bus) ---- */
  var topicSelect = document.getElementById("topic");
  var realestateFields = document.getElementById("realestate-fields");
  var rentalFields = document.getElementById("rental-fields");
  var charterFields = document.getElementById("charter-fields");
  var studyFields = document.getElementById("study-fields");

  var TOPIC_MODES = {
    "租車服務": "rental",
    "包車諮詢": "charter",
    "日本留學": "study"
  };

  function setTopicMode(mode) {
    if (!realestateFields || !rentalFields || !charterFields || !studyFields) return;
    realestateFields.style.display = mode === "realestate" ? "" : "none";
    rentalFields.style.display = mode === "rental" ? "" : "none";
    charterFields.style.display = mode === "charter" ? "" : "none";
    studyFields.style.display = mode === "study" ? "" : "none";

    var purpose = document.getElementById("purpose");
    var budget = document.getElementById("budget");
    var rentalIds = ["pickup_date", "pickup_time", "return_date", "return_time"];
    var charterIds = ["charter_start_date", "charter_start_time", "charter_end_date", "charter_end_time"];
    var studyIds = ["study_region", "study_type", "study_intake"];

    if (purpose) purpose.disabled = mode !== "realestate";
    if (budget) budget.disabled = mode !== "realestate";
    rentalIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = mode !== "rental";
    });
    charterIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = mode !== "charter";
    });
    studyIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.disabled = mode !== "study";
    });
  }

  function modeForTopic(value) {
    return TOPIC_MODES[value] || "realestate";
  }

  if (topicSelect) {
    topicSelect.addEventListener("change", function () {
      setTopicMode(modeForTopic(topicSelect.value));
    });

    /* Pre-fill from a link like contact.html?topic=租車服務&car=本田+N-BOX
       or contact.html?topic=包車諮詢 */
    var params = new URLSearchParams(window.location.search);
    var topicParam = params.get("topic");
    if (topicParam) {
      for (var i = 0; i < topicSelect.options.length; i++) {
        if (topicSelect.options[i].value === topicParam) {
          topicSelect.value = topicParam;
          break;
        }
      }
    }
    setTopicMode(modeForTopic(topicSelect.value));

    var carParam = params.get("car");
    var messageEl = document.getElementById("message");
    if (carParam && messageEl && !messageEl.value) {
      messageEl.value = document.documentElement.getAttribute("lang") === "ja"
        ? "お問い合わせ車種：" + carParam + "\n貸出日時：\n返却日時：\n"
        : "想詢問車款：" + carParam + "\n借車日期時間：\n還車日期時間：\n";
    }

    /* Pre-fill study-abroad region / school type from a link like
       study-abroad.html's region chips or school-type cards:
       contact.html?topic=日本留學&region=關東地區（含東京）
       contact.html?topic=日本留學&stype=語言學校（日本語教育） */
    var regionParam = params.get("region");
    var studyRegionEl = document.getElementById("study_region");
    if (regionParam && studyRegionEl) {
      for (var r = 0; r < studyRegionEl.options.length; r++) {
        if (studyRegionEl.options[r].value === regionParam) {
          studyRegionEl.value = regionParam;
          break;
        }
      }
    }
    var stypeParam = params.get("stype");
    var studyTypeEl = document.getElementById("study_type");
    if (stypeParam && studyTypeEl) {
      for (var s = 0; s < studyTypeEl.options.length; s++) {
        if (studyTypeEl.options[s].value === stypeParam) {
          studyTypeEl.value = stypeParam;
          break;
        }
      }
    }
  }

  /* Default the time selects to a sensible value (09:00) so they aren't
     stuck on 12:00am when a user never touches them. */
  ["pickup_time", "return_time", "charter_start_time", "charter_end_time"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.value = "09:00";
  });

  /* ---- Contact form: sends directly, no email client needed ----
     Uses Web3Forms (https://web3forms.com) — a free, keyless-signup
     service for static sites. The access key below must be replaced
     with the real one before the form will deliver mail; see the
     README for the 1-minute setup. */
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var statusEl = document.getElementById("form-status");
      var submitBtn = form.querySelector("button[type=submit]");
      var accessKey = form.querySelector('input[name="access_key"]').value;
      var lang = document.documentElement.getAttribute("lang") === "ja" ? "ja" : "zh";
      var msgs = {
        placeholder: {
          zh: "表單尚未設定完成，請聯絡網站管理者（需先至 web3forms.com 取得 Access Key）。",
          ja: "フォームの設定が未完了です（web3forms.com でアクセスキーを取得してください）。"
        },
        sending: { zh: "傳送中…", ja: "送信中…" },
        success: { zh: "已送出，我們會盡快與您聯繫，謝謝！", ja: "送信しました。担当者より折り返しご連絡いたします。" },
        error: { zh: "傳送失敗，請改用 LINE 或直接寄信給我們。", ja: "送信に失敗しました。LINEまたはメールで直接ご連絡ください。" }
      };

      if (!accessKey || accessKey.indexOf("PASTE_YOUR") === 0) {
        statusEl.textContent = msgs.placeholder[lang];
        return;
      }

      statusEl.textContent = msgs.sending[lang];
      if (submitBtn) submitBtn.disabled = true;

      var data = new FormData(form);
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data
      })
        .then(function (res) { return res.json(); })
        .then(function (json) {
          if (json.success) {
            statusEl.textContent = msgs.success[lang];
            form.reset();
          } else {
            statusEl.textContent = msgs.error[lang];
          }
        })
        .catch(function () {
          statusEl.textContent = msgs.error[lang];
        })
        .finally(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }
})();
