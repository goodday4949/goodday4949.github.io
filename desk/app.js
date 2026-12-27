/* ==========================================================================
   굿데이 중개노트 (/desk/) — app.js
   eXp Korea | 공인중개사 한상우
   - 무가입 · 무서버 DB · 100% 브라우저 로컬 저장(localStorage)
   - 외부 전송은 없음. 아래 GA4_ID / 광고 슬롯을 켰을 때만 해당 스크립트를 붙입니다.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. 설정 블록 (배포 전에 여기만 바꾸면 됩니다)
     ------------------------------------------------------------------------ */

  // 측정 슬롯 — GA4 측정 ID(예: "G-XXXXXXXXXX")를 넣으면 아래 이벤트가 자동 집계됩니다.
  //   copy_template · add_ad_d3 · click_exp_guide · click_calc · share_desk (+ 보조 이벤트)
  var GA4_ID = "";

  var CONFIG = {
    DESK_URL: "https://goodday4949.github.io/desk/",
    HOME_URL: "https://goodday4949.github.io/",
    CALC_URL: "https://goodday4949.github.io/calc/",
    BLOG_GOODDAY: "https://blog.naver.com/goodday4949",
    BLOG_JIEUMB: "https://blog.naver.com/jieumb",
    EXP_GUIDE: "https://blog.naver.com/jieumb/224527781174",
    YOUTUBE: "https://www.youtube.com/@goodday4949_tv",
    INSTAGRAM: "https://www.instagram.com/goodday4949_tv"
  };

  // 전자책·실무 키트 예약 슬롯 (2027년 1월 출시 예정)
  //   출시 때 enabled: true 로 바꾸고 url·title·ctaLabel·description 만 교체하면 배너가 바로 켜집니다.
  var PROMO_KIT_CONFIG = {
    enabled: false,
    badge: "2027년 1월 출시 예정",
    title: "거래완료 광고 D-3 실무 키트 · 업데이트 받기",
    description: "신입·1인 중개사를 위한 실무 체크리스트와 업데이트 소식을 정리해 전해드립니다. 지금은 jieumb 안내 글에서 받아 보실 수 있습니다.",
    ctaLabel: "업데이트·실무 체크리스트 받기",
    url: "https://blog.naver.com/jieumb/224527781174"
  };

  // 광고 / 스폰서 / 제휴 슬롯 (기본 OFF → enabled:false 이면 빈 박스가 전혀 보이지 않습니다)
  //   mode:
  //     "sponsor"   · 직접 스폰서 배너 (텍스트 카드 또는 imageUrl 배너)
  //     "affiliate" · 제휴·어필리에이트 링크 (disclosureText 자동 노출)
  //     "adsense"   · Google AdSense (adsenseClient · adsenseSlot 필요)
  //   imageUrl 이 있으면 텍스트 배너 대신 반응형 이미지 배너로 렌더링됩니다.
  //   링크에는 자동으로 rel="noopener noreferrer sponsored" 가 붙습니다.
  var AD_SLOT_CONFIG = {
    enabled: false,
    mode: "sponsor",
    label: "광고",
    headline: "",
    subtext: "",
    href: "",
    disclosureText: "",   // 비우면 mode="affiliate"는 쿠팡 파트너스 문구, 그 외에는 일반 광고 고지 문구가 자동 노출됩니다.
    adsenseClient: "",    // 예: "ca-pub-1234567890123456" (mode="adsense")
    adsenseSlot: "",      // 예: "1234567890" (mode="adsense")
    imageUrl: "",         // 있으면 텍스트 카드 대신 반응형 이미지 배너로 렌더링 (max-width:100%, border-radius:10px)
    imageAlt: "",         // 이미지 대체 텍스트
    ctaText: "자세히 보기" // 텍스트 카드 모드 버튼 문구
  };

  // Pro 유료 플랜·기능 안내 슬롯 (기본 OFF → enabled:false 이면 아무것도 보이지 않습니다)
  //   수익화 확장 예: 다기기 동기화·팀 공유 대장·자동 알림 등 유료 플랜을 열 때
  //   enabled: true 로 바꾸고 badge·title·description·features·ctaLabel·url 만 채우면 하단에 안내 카드가 나타납니다.
  var PRO_PLAN_CONFIG = {
    enabled: false,
    badge: "Pro",
    title: "굿데이 중개노트 Pro",
    description: "여러 기기 동기화·팀 공유 대장·자동 D-3 알림 등 유료 기능을 준비 중입니다.",
    features: [],
    ctaLabel: "출시 알림 받기",
    url: ""
  };

  /* ------------------------------------------------------------------------
     2. 상수 / 상태
     ------------------------------------------------------------------------ */
  var STORAGE_KEY = "goodday-desk-state-v1";
  var THEME_KEY = "gd_desk_theme";
  var PLATFORMS = ["네이버", "직방", "당근", "블로그"];
  var LISTING_STATUSES = ["접수", "광고중", "계약완료", "광고삭제완료"];
  var STATUS_TONE = { "접수": "neutral", "광고중": "accent", "계약완료": "warn", "광고삭제완료": "calm" };
  var CLIENT_INTENTS = ["매수", "매도", "전세", "월세", "임대", "기타"];
  var WRITER_TYPES = ["매매", "전세", "월세", "상가·상업용"];
  var FOOTER_LINK = "\n\n— 무료 도구: 굿데이 중개노트 (거래완료 광고 D-3 관리·문구 3초 생성)\n" +
    CONFIG.DESK_URL + "?utm_source=template_footer&utm_medium=copy";
  var SHARE_UTM = "?utm_source=desk_share&utm_medium=social&utm_campaign=desk_launch";
  var SHARE_TEXT = "거래완료 매물 광고 삭제 D-3 관리, 매물·손님 대장, 손님 안내 문자·홍보 문구 3초 생성까지 — 가입 없이 브라우저에만 저장되는 무료 중개 실무 웹툴";

  var FUNNEL_LINKS = [
    { url: CONFIG.EXP_GUIDE, text: "eXp Korea 합류·협업 안내", track: "click_exp_guide" },
    { url: CONFIG.CALC_URL, text: "무료 부동산 계산기", track: "click_calc" },
    { url: CONFIG.YOUTUBE, text: "굿데이 부동산 TV", track: "click_youtube" }
  ];
  var funnelIdx = 0;

  var state = null;
  var activeTab = "brief";
  var editingListingId = null;
  var editingClientId = null;
  var toastTimer = null;
  var modalResolve = null;
  var modalPrevFocus = null;

  /* ------------------------------------------------------------------------
     3. 유틸리티
     ------------------------------------------------------------------------ */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return "i-" + crypto.randomUUID().slice(0, 8);
    return "i-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function todayStr() { return ymd(new Date()); }
  function parseYmd(s) {
    var p = String(s || "").split("-").map(Number);
    return new Date(p[0] || 1970, (p[1] || 1) - 1, p[2] || 1);
  }
  function isValidYmd(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !isNaN(parseYmd(s).getTime()); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(from, to) {
    // 달력 날짜 기준 차이 (to - from)
    var a = parseYmd(from), b = parseYmd(to);
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  }
  var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
  function fmtKo(s) { var d = parseYmd(s); return (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + WEEKDAYS[d.getDay()] + ")"; }
  function fmtLongKo(s) { var d = parseYmd(s); return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일"; }
  function fmtFullWithDay(s) { var d = parseYmd(s); return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + WEEKDAYS[d.getDay()] + ")"; }
  function fmtShort(s) { var d = parseYmd(s); return (d.getMonth() + 1) + "/" + d.getDate(); }
  function eucKrBytes(s) {
    var n = 0;
    for (var i = 0; i < s.length; i++) n += s.charCodeAt(i) < 128 ? 1 : 2;
    return n;
  }

  /* ------------------------------------------------------------------------
     4. 상태 저장 / 복원
     ------------------------------------------------------------------------ */
  function defaultWriter() {
    return { name: "", type: "매매", region: "", price: "", area: "", floor: "", points: "", customer: "", extra: "", contact: "", platform: "" };
  }
  function defaultState() {
    return {
      version: 1,
      listings: [],
      clients: [],
      d3: [],
      ui: {
        writer: defaultWriter(),
        writerFooter: false,
        writerTab: "sms",
        listingFilter: "전체",
        clientFilter: "전체",
        listingSearch: "",
        clientSearch: ""
      }
    };
  }
  function normalizePlatforms(p) {
    var out = {};
    PLATFORMS.forEach(function (name) { out[name] = !!(p && p[name]); });
    return out;
  }
  function normalizeState(raw) {
    var s = defaultState();
    if (!raw || typeof raw !== "object") return s;
    if (Array.isArray(raw.listings)) {
      s.listings = raw.listings.filter(function (x) { return x && typeof x === "object"; }).map(function (x) {
        return {
          id: String(x.id || uid()),
          name: String(x.name || "이름 없는 매물").slice(0, 120),
          type: WRITER_TYPES.concat(["기타"]).indexOf(x.type) >= 0 ? x.type : "기타",
          region: String(x.region || ""),
          price: String(x.price || ""),
          status: LISTING_STATUSES.indexOf(x.status) >= 0 ? x.status : "접수",
          memo: String(x.memo || ""),
          createdAt: x.createdAt || new Date().toISOString()
        };
      });
    }
    if (Array.isArray(raw.clients)) {
      s.clients = raw.clients.filter(function (x) { return x && typeof x === "object"; }).map(function (x) {
        return {
          id: String(x.id || uid()),
          name: String(x.name || "이름 없음").slice(0, 60),
          phone: String(x.phone || ""),
          intent: CLIENT_INTENTS.indexOf(x.intent) >= 0 ? x.intent : "기타",
          budget: String(x.budget || ""),
          nextContact: isValidYmd(x.nextContact) ? x.nextContact : "",
          memo: String(x.memo || ""),
          createdAt: x.createdAt || new Date().toISOString()
        };
      });
    }
    if (Array.isArray(raw.d3)) {
      s.d3 = raw.d3.filter(function (x) { return x && typeof x === "object" && isValidYmd(x.notifiedAt); }).map(function (x) {
        return {
          id: String(x.id || uid()),
          listingId: x.listingId ? String(x.listingId) : null,
          name: String(x.name || "이름 없는 매물").slice(0, 120),
          notifiedAt: x.notifiedAt,
          platforms: normalizePlatforms(x.platforms),
          createdAt: x.createdAt || new Date().toISOString()
        };
      });
    }
    if (raw.ui && typeof raw.ui === "object") {
      var ui = raw.ui;
      if (ui.writer && typeof ui.writer === "object") {
        var w = defaultWriter();
        Object.keys(w).forEach(function (k) { if (typeof ui.writer[k] === "string") w[k] = ui.writer[k]; });
        if (WRITER_TYPES.indexOf(w.type) < 0) w.type = "매매";
        s.ui.writer = w;
      }
      s.ui.writerFooter = !!ui.writerFooter;
      s.ui.writerTab = ["sms", "promo", "remove", "cp"].indexOf(ui.writerTab) >= 0 ? ui.writerTab : "sms";
      s.ui.listingFilter = ui.listingFilter || "전체";
      s.ui.clientFilter = ui.clientFilter || "전체";
      s.ui.listingSearch = String(ui.listingSearch || "");
      s.ui.clientSearch = String(ui.clientSearch || "");
    }
    return s;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return defaultState();
    }
  }
  function save(silent) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      var el = $("save-state");
      if (el) {
        var d = new Date();
        el.textContent = "자동 저장됨 " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
        el.classList.add("pulse");
        setTimeout(function () { el.classList.remove("pulse"); }, 600);
      }
    } catch (e) {
      toast("브라우저 저장 공간에 저장하지 못했습니다. 백업(JSON)을 받아 두세요.", { link: false });
    }
  }

  /* ------------------------------------------------------------------------
     5. 측정 이벤트 (GA4 슬롯)
     ------------------------------------------------------------------------ */
  var trackLog = [];
  window.deskTrackLog = trackLog;
  function initAnalytics() {
    if (!GA4_ID) return;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA4_ID);
  }
  function trackEvent(name, params) {
    var p = params || {};
    trackLog.push({ name: name, params: p, at: Date.now() });
    if (GA4_ID && typeof window.gtag === "function") {
      try { window.gtag("event", name, p); } catch (e) { /* noop */ }
    }
  }
  document.addEventListener("click", function (e) {
    var el = e.target.closest ? e.target.closest("[data-track]") : null;
    if (!el) return;
    var name = el.getAttribute("data-track");
    if (name) trackEvent(name, { href: el.getAttribute("href") || "" });
  });

  /* ------------------------------------------------------------------------
     5-1. 테마 (라이트 / 다크)
     - 저장값 localStorage["gd_desk_theme"] 우선, 없으면 기기 설정(prefers-color-scheme)
     - <head> 인라인 스크립트가 첫 페인트 전에 html[data-theme] 설정(FOUC 방지)
     ------------------------------------------------------------------------ */
  function storedTheme() {
    try {
      var t = localStorage.getItem(THEME_KEY);
      return (t === "light" || t === "dark") ? t : null;
    } catch (e) { return null; }
  }
  function systemTheme() {
    return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  }
  function currentTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    return (t === "light" || t === "dark") ? t : systemTheme();
  }
  function applyTheme(theme) {
    var t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    var meta = $("meta-theme-color");
    if (meta) meta.setAttribute("content", t === "dark" ? "#0F1115" : "#F6F7F9");
    var btn = $("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      btn.setAttribute("title", t === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환");
    }
  }
  function initTheme() {
    applyTheme(currentTheme());
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-color-scheme: dark)");
      var onSystemChange = function () { if (!storedTheme()) applyTheme(systemTheme()); };
      if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
      else if (mq.addListener) mq.addListener(onSystemChange);
    }
    var btn = $("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var next = currentTheme() === "dark" ? "light" : "dark";
        try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* noop */ }
        applyTheme(next);
        trackEvent("toggle_theme", { theme: next });
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. 토스트 / 확인 모달
     ------------------------------------------------------------------------ */
  function nextFunnel() {
    var f = FUNNEL_LINKS[funnelIdx % FUNNEL_LINKS.length];
    funnelIdx++;
    return f;
  }
  function toast(msg, opts) {
    opts = opts || {};
    var t = $("toast"), msgEl = $("toast-msg"), linkEl = $("toast-link");
    if (!t) return;
    msgEl.textContent = msg;
    var link = opts.link === false ? null : (opts.link || nextFunnel());
    if (link) {
      linkEl.href = link.url;
      linkEl.textContent = link.text + " ↗";
      linkEl.setAttribute("data-track", link.track || "click_toast_funnel");
      linkEl.hidden = false;
    } else {
      linkEl.hidden = true;
    }
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add("show"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove("show");
      setTimeout(function () { if (!t.classList.contains("show")) t.hidden = true; }, 240);
    }, opts.duration || 3400);
  }

  function askConfirm(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      modalResolve = resolve;
      modalPrevFocus = document.activeElement;
      $("modal-title").textContent = opts.title || "확인";
      $("modal-text").textContent = opts.text || "";
      var ok = $("modal-ok");
      ok.textContent = opts.okLabel || "확인";
      ok.className = opts.danger ? "btn-danger" : "btn-primary";
      $("modal-cancel").textContent = opts.cancelLabel || "취소";
      $("modal").hidden = false;
      $("modal-cancel").focus();
    });
  }
  function closeModal(result) {
    var m = $("modal");
    if (!m || m.hidden) return;
    m.hidden = true;
    var r = modalResolve;
    modalResolve = null;
    if (modalPrevFocus && typeof modalPrevFocus.focus === "function") {
      try { modalPrevFocus.focus(); } catch (e) { /* noop */ }
    }
    if (r) r(result);
  }

  /* ------------------------------------------------------------------------
     7. 탭
     ------------------------------------------------------------------------ */
  function setTab(name, opts) {
    opts = opts || {};
    if (["brief", "d3", "ledger", "writer"].indexOf(name) < 0) name = "brief";
    activeTab = name;
    var tabs = document.querySelectorAll('[role="tab"][data-tab]');
    tabs.forEach(function (btn) {
      var on = btn.getAttribute("data-tab") === name;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });
    ["brief", "d3", "ledger", "writer"].forEach(function (n) {
      var p = $("panel-" + n);
      if (p) p.hidden = n !== name;
    });
    if (opts.updateHash !== false) {
      try { history.replaceState(null, "", "#" + name); } catch (e) { /* noop */ }
    }
    if (opts.focus) {
      var tabEl = $("tab-" + name);
      if (tabEl) tabEl.focus();
    }
  }

  /* ------------------------------------------------------------------------
     8. 광고 D-3 계산 로직
     ------------------------------------------------------------------------ */
  // 국토교통부고시 제2026-345호 제5조제2항제5호: 통보받은 날부터 3일 이내 삭제
  // 가장 짧게 세는 셈법(통보일을 첫날로 포함): 마감일 = 통보일 + 2일
  function d3Status(item, today) {
    today = today || todayStr();
    var deadline = addDays(item.notifiedAt, 2);
    var diff = diffDays(today, deadline);       // 0이면 오늘이 마감일, 음수면 지남
    var remaining = diff + 1;                     // 통보일 포함 셈
    var doneCount = PLATFORMS.filter(function (p) { return !!(item.platforms && item.platforms[p]); }).length;
    var complete = doneCount === PLATFORMS.length;
    var out = { deadline: deadline, diff: diff, remaining: remaining, complete: complete, doneCount: doneCount };
    if (complete) {
      out.tone = "done"; out.badge = "삭제 완료"; out.short = "완료";
    } else if (diff < 0) {
      out.tone = "over"; out.badge = "기한 초과 +" + (-diff) + "일"; out.short = "기한 초과";
    } else if (remaining >= 3) {
      out.tone = "calm"; out.badge = "D-" + remaining; out.short = "여유";
    } else if (remaining === 2) {
      out.tone = "warn"; out.badge = "D-2"; out.short = "주의";
    } else {
      out.tone = "urgent"; out.badge = "D-1"; out.short = "오늘 마감";
    }
    return out;
  }
  function d3Message(st) {
    if (st.complete) return "모든 플랫폼 광고를 삭제 완료 처리했습니다.";
    if (st.tone === "over") return "마감일(" + fmtShort(st.deadline) + ")이 " + (-st.diff) + "일 지났습니다. 지금 바로 광고를 내려 주세요.";
    if (st.remaining === 1) return "오늘 안에 남은 플랫폼 광고를 모두 삭제해야 합니다.";
    if (st.remaining === 2) return "미리 오늘 내려 두면 안전합니다.";
    if (st.remaining === 3) return "통보일을 포함해 3일째 되는 날이 마감입니다. 오늘 삭제하면 가장 안전합니다.";
    return "통보일이 아직 오지 않았습니다. 통보받은 날을 첫날로 세어 계산합니다.";
  }
  function d3ProgressText(item) {
    var done = PLATFORMS.filter(function (p) { return item.platforms[p]; }).length;
    return done + "/" + PLATFORMS.length + " 삭제";
  }
  function d3CardHTML(item, today) {
    var st = d3Status(item, today);
    var boxes = PLATFORMS.map(function (p) {
      var on = !!item.platforms[p];
      return '<label class="pf-chip' + (on ? " on" : "") + '"><input type="checkbox" data-pf="' + esc(p) + '"' + (on ? " checked" : "") + ' aria-label="' + esc(item.name) + " " + esc(p) + ' 광고 삭제 완료"><span>' + esc(p) + "</span></label>";
    }).join("");
    return '' +
      '<article class="d3-item tone-' + st.tone + '" data-id="' + esc(item.id) + '">' +
        '<div class="d3-top">' +
          '<span class="d3-badge tone-' + st.tone + '">' + esc(st.badge) + "</span>" +
          '<h3 class="d3-name">' + esc(item.name) + "</h3>" +
          '<div class="d3-foot">' +
            '<span class="pf-progress" data-progress>' + esc(d3ProgressText(item)) + "</span>" +
            (st.complete ? "" : '<button type="button" class="btn small" data-act="d3-ics" aria-label="' + esc(item.name) + ' 광고 삭제 마감을 캘린더에 저장">캘린더</button>') +
            '<button type="button" class="btn small danger" data-act="d3-del" aria-label="' + esc(item.name) + ' D-3 일정 삭제">삭제</button>' +
          "</div>" +
        "</div>" +
        '<div class="d3-dates">' +
          "<span>통보일 <strong>" + esc(fmtKo(item.notifiedAt)) + "</strong></span>" +
          "<span>삭제 마감 <strong>" + esc(fmtKo(st.deadline)) + "</strong></span>" +
        "</div>" +
        '<p class="d3-msg">' + esc(d3Message(st)) + "</p>" +
        '<div class="d3-pfs" role="group" aria-label="' + esc(item.name) + ' 플랫폼별 광고 삭제 완료 체크">' + boxes + "</div>" +
      "</article>";
  }
  function sortedD3(today) {
    return state.d3.map(function (item) { return { item: item, info: d3Status(item, today) }; })
      .sort(function (a, b) {
        if (a.info.complete !== b.info.complete) return a.info.complete ? 1 : -1;
        return a.info.diff - b.info.diff;
      });
  }

  /* ------------------------------------------------------------------------
     8-1. 광고 D-3 마감 캘린더(.ics) 파일 저장
     - 마감일 오전 9:00(KST) = 같은 날짜 00:00Z (UTC 표기로 모든 캘린더 앱 호환)
     - VALARM 2개: 전날 09:00(KST) -P1D · 당일 09:00(KST) PT0M
     ------------------------------------------------------------------------ */
  function utf8Octets(ch) {
    var c = ch.codePointAt(0);
    if (c < 0x80) return 1;
    if (c < 0x800) return 2;
    if (c < 0x10000) return 3;
    return 4;
  }
  function icsEscapeText(s) {
    return String(s == null ? "" : s)
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,");
  }
  function icsFold(line) {
    // RFC 5545: 한 줄 75옥텟 이하, 연결 줄은 공백 1칸으로 시작. UTF-8 글자 중간은 자르지 않는다.
    var chars = Array.from(String(line));
    var out = [];
    var cur = "", bytes = 0;
    for (var i = 0; i < chars.length; i++) {
      var b = utf8Octets(chars[i]);
      if (bytes + b > 75 && cur) {
        out.push(cur);
        cur = " ";
        bytes = 1;
      }
      cur += chars[i];
      bytes += b;
    }
    out.push(cur);
    return out.join("\r\n");
  }
  function icsStampUtc(d) {
    d = d || new Date();
    return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + "T" +
      pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + "Z";
  }
  function buildD3Ics(item) {
    var st = d3Status(item);
    var ymdCompact = st.deadline.replace(/-/g, "");
    var pending = pendingPlatforms(item);
    var descLines = [
      "통보일: " + fmtFullWithDay(item.notifiedAt),
      "삭제 마감일: " + fmtFullWithDay(st.deadline) + " 오전 9:00 (" + (st.complete ? "삭제 완료" : st.badge) + " 기준)",
      "미삭제 플랫폼: " + pending.join(", "),
      "근거: 국토교통부고시 제2026-345호 제5조제2항제5호 — 계약 체결 사실을 통보받은 날부터 3일 이내 표시·광고 삭제",
      "실무 안전선: 계약이 끝나면 당일 바로 광고를 내리는 것이 가장 안전합니다.",
      "굿데이 중개노트: " + CONFIG.DESK_URL
    ];
    var lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Goodday Junggae Note//Desk//KO",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:goodday-desk-d3-" + String(item.id).replace(/[^A-Za-z0-9_-]/g, "") + "@goodday4949.github.io",
      "DTSTAMP:" + icsStampUtc(new Date()),
      "DTSTART:" + ymdCompact + "T000000Z",
      "DTEND:" + ymdCompact + "T003000Z",
      "SUMMARY:" + icsEscapeText("[광고 삭제 마감] " + item.name),
      "DESCRIPTION:" + icsEscapeText(descLines.join("\n")),
      "URL:" + CONFIG.DESK_URL,
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEscapeText("내일이 광고 삭제 마감일입니다 · " + item.name),
      "END:VALARM",
      "BEGIN:VALARM",
      "TRIGGER:PT0M",
      "ACTION:DISPLAY",
      "DESCRIPTION:" + icsEscapeText("오늘 오전 9시 광고 삭제 마감 · " + item.name),
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ];
    return { filename: "goodday-desk-d3-" + ymdCompact + ".ics", content: lines.map(icsFold).join("\r\n") + "\r\n", deadline: st.deadline };
  }
  function downloadD3Ics(item) {
    var ics = buildD3Ics(item);
    download(ics.filename, ics.content, "text/calendar;charset=utf-8");
    trackEvent("download_d3_ics", { deadline: ics.deadline });
    return ics;
  }

  /* ------------------------------------------------------------------------
     9. ① 오늘의 브리핑
     ------------------------------------------------------------------------ */
  function renderBrief() {
    var today = todayStr();
    $("brief-date").textContent = fmtFullWithDay(today) + " · 오늘 기준";

    var infoList = sortedD3(today);
    var activeD3 = infoList.filter(function (x) { return !x.info.complete; });
    var urgent = activeD3.filter(function (x) { return x.info.tone !== "calm"; });
    var overdueD3 = activeD3.filter(function (x) { return x.info.tone === "over"; });

    var inProgress = state.listings.filter(function (l) { return l.status === "접수" || l.status === "광고중"; }).length;
    var dueClients = state.clients.filter(function (c) { return c.nextContact && c.nextContact <= today; })
      .sort(function (a, b) { return a.nextContact < b.nextContact ? -1 : 1; });
    var overdueClients = dueClients.filter(function (c) { return c.nextContact < today; }).length;
    var weekEnd = addDays(today, 7);
    var upcomingClients = state.clients.filter(function (c) { return c.nextContact && c.nextContact > today && c.nextContact <= weekEnd; }).length;

    // 요약 타일
    var d3Tone = urgent.length ? (overdueD3.length ? "over" : "urgent") : "calm";
    var contactTone = dueClients.length ? (overdueClients ? "over" : "warn") : "calm";
    var tiles = [
      { label: "진행 중 매물", num: inProgress, unit: "건", sub: "전체 매물 " + state.listings.length + "건", tone: "accent" },
      { label: "광고 D-3 임박·초과", num: urgent.length, unit: "건", sub: overdueD3.length ? "기한 초과 " + overdueD3.length + "건 포함" : "관리 중 " + activeD3.length + "건", tone: d3Tone },
      { label: "오늘·지연 연락", num: dueClients.length, unit: "명", sub: overdueClients ? "지연 " + overdueClients + "명 포함" : "오늘 연락할 손님", tone: contactTone },
      { label: "손님", num: state.clients.length, unit: "명", sub: "이번 주 연락 예정 " + upcomingClients + "명", tone: "calm" }
    ];
    $("brief-stats").innerHTML = tiles.map(function (t) {
      return '<div class="stat tone-' + t.tone + '">' +
        '<span class="stat-label">' + esc(t.label) + "</span>" +
        '<span class="stat-num">' + t.num + "<small>" + esc(t.unit) + "</small></span>" +
        '<span class="stat-sub">' + esc(t.sub) + "</span>" +
        "</div>";
    }).join("");

    // 광고 삭제 임박
    $("brief-d3-count").textContent = urgent.length + "건";
    var d3ListEl = $("brief-d3-list");
    if (urgent.length) {
      d3ListEl.innerHTML = urgent.map(function (x) {
        return '<div class="brief-row">' +
          '<span class="chip tone-' + x.info.tone + '">' + esc(x.info.badge) + "</span>" +
          '<div class="grow"><span class="name">' + esc(x.item.name) + "</span>" +
          '<span class="sub">삭제 마감 ' + esc(fmtKo(x.info.deadline)) + " · " + esc(d3ProgressText(x.item)) + "</span></div>" +
          '<button type="button" class="btn small" data-act="goto-d3" data-id="' + esc(x.item.id) + '">관리</button>' +
          "</div>";
      }).join("");
    } else if (activeD3.length) {
      d3ListEl.innerHTML = '<div class="empty">임박한 광고 삭제 마감은 없습니다.<br>D-3 일정 ' + activeD3.length + "건은 아직 여유가 있습니다.</div>";
    } else {
      d3ListEl.innerHTML = '<div class="empty">지금은 관리 중인 광고 D-3 일정이 없습니다.<br>거래완료 통보를 받았다면 <strong>[＋ 광고 D-3 등록]</strong>으로 바로 일정을 잡아 보세요.</div>';
    }

    // 오늘 일정·연락
    $("brief-sched-count").textContent = dueClients.length + "명";
    var schedEl = $("brief-schedule");
    var schedHTML = "";
    if (dueClients.length) {
      schedHTML += dueClients.map(function (c) {
        var late = c.nextContact < today;
        var lateDays = late ? -diffDays(c.nextContact, today) : 0;
        var badge = late ? '<span class="chip tone-over">' + lateDays + "일 지남</span>" : '<span class="chip tone-warn">오늘</span>';
        var tel = c.phone ? '<a href="tel:' + esc(c.phone.replace(/[^0-9+]/g, "")) + '">' + esc(c.phone) + "</a>" : "";
        return '<div class="brief-row">' + badge +
          '<div class="grow"><span class="name">' + esc(c.name) + (c.intent ? " · " + esc(c.intent) : "") + "</span>" +
          '<span class="sub">' + esc(c.budget || "") + (c.budget && tel ? " · " : "") + tel + (c.memo ? " · " + esc(c.memo) : "") + "</span></div>" +
          '<button type="button" class="btn small" data-act="goto-ledger">대장</button>' +
          "</div>";
      }).join("");
    } else {
      schedHTML += '<div class="empty">오늘 예정된 손님 연락이 없습니다.<br>다가오는 일정은 ③ 매물·손님 대장의 <strong>다음 연락일</strong>로 관리해 보세요.</div>';
    }
    var d3Today = activeD3.filter(function (x) { return x.info.diff === 0; });
    if (d3Today.length) {
      schedHTML += d3Today.map(function (x) {
        return '<div class="brief-row"><span class="chip tone-urgent">오늘 마감</span>' +
          '<div class="grow"><span class="name">' + esc(x.item.name) + "</span><span class=\"sub\">광고 삭제 마감일이 오늘입니다.</span></div>" +
          '<button type="button" class="btn small" data-act="goto-d3" data-id="' + esc(x.item.id) + '">관리</button></div>';
      }).join("");
    }
    var upcoming = state.clients.filter(function (c) { return c.nextContact && c.nextContact > today && c.nextContact <= weekEnd; })
      .sort(function (a, b) { return a.nextContact < b.nextContact ? -1 : 1; }).slice(0, 3);
    if (!dueClients.length && upcoming.length) {
      schedHTML += '<div class="brief-row" style="border-top:1px solid var(--line)"><div class="grow"><span class="sub" style="font-size:12px;color:var(--quiet);font-weight:700">다가오는 연락</span>' +
        upcoming.map(function (c) {
          return '<span class="name" style="font-weight:600;font-size:13.5px">' + esc(fmtKo(c.nextContact)) + " · " + esc(c.name) + (c.intent ? " (" + esc(c.intent) + ")" : "") + "</span>";
        }).join("") + "</div></div>";
    }
    schedEl.innerHTML = schedHTML;

    // 오늘의 다음 행동 체크리스트
    var actions = [];
    urgent.forEach(function (x) {
      if (x.info.tone === "over") {
        actions.push({ text: x.item.name + " — 기한 " + (-x.info.diff) + "일 초과, 지금 바로 광고 삭제", sub: "삭제 안 된 플랫폼: " + pendingPlatforms(x.item).join(" · "), act: "goto-d3", id: x.item.id, label: "관리" });
      } else if (x.info.remaining === 1) {
        actions.push({ text: x.item.name + " — 오늘 안에 남은 플랫폼 광고 삭제", sub: "삭제 안 된 플랫폼: " + pendingPlatforms(x.item).join(" · "), act: "goto-d3", id: x.item.id, label: "관리" });
      } else {
        actions.push({ text: x.item.name + " — D-2, 오늘 미리 광고 내려 두기", sub: "삭제 마감 " + fmtKo(x.info.deadline), act: "goto-d3", id: x.item.id, label: "관리" });
      }
    });
    state.listings.forEach(function (l) {
      if (l.status !== "계약완료") return;
      var linked = state.d3.some(function (d) { return d.listingId === l.id; }) ||
        state.d3.some(function (d) { return !d.listingId && d.name === l.name; });
      if (!linked) {
        actions.push({ text: l.name + " — 계약완료 매물, 광고 D-3 일정 잡기", sub: "통보일을 넣으면 삭제 마감일을 계산합니다.", act: "start-d3", id: l.id, label: "D-3 등록" });
      }
    });
    dueClients.forEach(function (c) {
      var late = c.nextContact < today;
      actions.push({
        text: c.name + (c.intent ? " (" + c.intent + ")" : "") + " 고객님께 연락",
        sub: late ? "다음 연락일 " + fmtShort(c.nextContact) + " · " + (-diffDays(c.nextContact, today)) + "일 지남" : "다음 연락일 오늘",
        act: "goto-ledger", id: c.id, label: "대장"
      });
    });
    var actEl = $("brief-actions");
    if (!actions.length) {
      actEl.innerHTML = '<li class="actions-empty"><div class="empty" style="width:100%">오늘 급한 마감·연락 일정이 없습니다.<br>④ 문구 3초 생성기로 홍보 문구를 미리 만들어 두거나, ② 광고 D-3 관리에서 거래완료 매물 일정을 잡아 보세요.</div></li>';
    } else {
      actEl.innerHTML = actions.map(function (a) {
        return '<li><span class="act-text">' + esc(a.text) + (a.sub ? "<small>" + esc(a.sub) + "</small>" : "") + "</span>" +
          '<button type="button" class="btn small" data-act="' + a.act + '" data-id="' + esc(a.id || "") + '">' + esc(a.label) + "</button></li>";
      }).join("");
    }
  }
  function pendingPlatforms(item) {
    var p = PLATFORMS.filter(function (x) { return !item.platforms[x]; });
    return p.length ? p : ["없음"];
  }

  /* ------------------------------------------------------------------------
     10. ② 광고 D-3 관리 화면
     ------------------------------------------------------------------------ */
  function renderD3ListingSelect() {
    var sel = $("d3-listing");
    if (!sel) return;
    var cur = sel.value;
    var opts = ['<option value="">직접 입력</option>'];
    state.listings.forEach(function (l) {
      opts.push('<option value="' + esc(l.id) + '">' + esc(l.name) + " · " + esc(l.status) + "</option>");
    });
    sel.innerHTML = opts.join("");
    if (cur && state.listings.some(function (l) { return l.id === cur; })) sel.value = cur;
  }
  function renderD3List() {
    var today = todayStr();
    var el = $("d3-list");
    var list = sortedD3(today);
    if (!list.length) {
      el.innerHTML = '<div class="empty">아직 등록된 광고 D-3 일정이 없습니다.<br>위에서 <strong>매물명</strong>과 <strong>계약완료 통보일</strong>을 넣고 <strong>[D-3 등록]</strong>을 누르면 삭제 마감일과 남은 날을 계산해 드립니다.</div>';
      return;
    }
    el.innerHTML = list.map(function (x) { return d3CardHTML(x.item, today); }).join("");
  }

  function submitD3(e) {
    e.preventDefault();
    var nameEl = $("d3-name"), dateEl = $("d3-notified"), selEl = $("d3-listing");
    var name = nameEl.value.trim();
    var notifiedAt = dateEl.value;
    if (!name) { toast("매물명을 입력해 주세요.", { link: false }); nameEl.focus(); return; }
    if (!isValidYmd(notifiedAt)) { toast("계약완료 통보일을 선택해 주세요.", { link: false }); dateEl.focus(); return; }
    var dup = state.d3.find(function (d) { return d.name === name && d.notifiedAt === notifiedAt; });
    if (dup) { toast("같은 매물·통보일로 등록된 D-3 일정이 이미 있습니다.", { link: false }); return; }
    var listingId = selEl.value || null;
    var item = {
      id: uid(), listingId: listingId, name: name, notifiedAt: notifiedAt,
      platforms: normalizePlatforms(null), createdAt: new Date().toISOString()
    };
    state.d3.push(item);
    if (listingId) {
      var l = state.listings.find(function (x) { return x.id === listingId; });
      if (l && l.status !== "광고삭제완료") l.status = "계약완료";
    }
    save();
    var st = d3Status(item);
    nameEl.value = "";
    dateEl.value = todayStr();
    selEl.value = "";
    renderAll();
    trackEvent("add_ad_d3", { badge: st.badge, days_left: Math.min(st.remaining, 3) });
    toast("D-3 일정을 등록했습니다. 삭제 마감 " + fmtKo(st.deadline) + " (" + st.badge + ")");
  }

  function onD3ListChange(e) {
    var cb = e.target.closest ? e.target.closest("input[data-pf]") : null;
    if (!cb) return;
    var card = cb.closest(".d3-item");
    var item = state.d3.find(function (d) { return d.id === card.getAttribute("data-id"); });
    if (!item) return;
    var pf = cb.getAttribute("data-pf");
    var wasComplete = PLATFORMS.every(function (p) { return item.platforms[p]; });
    item.platforms[pf] = cb.checked;
    var nowComplete = PLATFORMS.every(function (p) { return item.platforms[p]; });
    if (nowComplete && !wasComplete && item.listingId) {
      var l = state.listings.find(function (x) { return x.id === item.listingId; });
      if (l) l.status = "광고삭제완료";
    }
    if (!nowComplete && wasComplete && item.listingId) {
      var l2 = state.listings.find(function (x) { return x.id === item.listingId; });
      if (l2 && l2.status === "광고삭제완료") l2.status = "계약완료";
    }
    save();
    if (nowComplete !== wasComplete) {
      renderAll();
      toast(nowComplete ? "'" + item.name + "' 광고 삭제 완료로 처리했습니다." : "완료 처리를 해제했습니다.");
    } else {
      renderD3List();
      var again = document.querySelector('.d3-item[data-id="' + item.id + '"] input[data-pf="' + pf + '"]');
      if (again) again.focus();
      renderBrief();
    }
  }

  function onD3ListClick(e) {
    var icsBtn = e.target.closest ? e.target.closest('[data-act="d3-ics"]') : null;
    if (icsBtn) {
      var icsCard = icsBtn.closest(".d3-item");
      var icsItem = state.d3.find(function (d) { return d.id === icsCard.getAttribute("data-id"); });
      if (!icsItem) return;
      downloadD3Ics(icsItem);
      toast("캘린더 파일(.ics)을 내려받았습니다. 열어서 저장하면 전날·당일 오전 9시 알림이 잡힙니다.");
      return;
    }
    var btn = e.target.closest ? e.target.closest('[data-act="d3-del"]') : null;
    if (!btn) return;
    var card = btn.closest(".d3-item");
    var id = card.getAttribute("data-id");
    var item = state.d3.find(function (d) { return d.id === id; });
    if (!item) return;
    askConfirm({
      title: "D-3 일정을 삭제할까요?",
      text: "'" + item.name + "' 일정을 목록에서 삭제합니다.\n매물 대장의 매물은 그대로 남습니다.",
      okLabel: "삭제",
      danger: true
    }).then(function (ok) {
      if (!ok) return;
      state.d3 = state.d3.filter(function (d) { return d.id !== id; });
      save();
      renderAll();
      toast("D-3 일정을 삭제했습니다.");
    });
  }

  /* ------------------------------------------------------------------------
     11. ③ 매물·손님 대장
     ------------------------------------------------------------------------ */
  function countBy(arr, fn) { return arr.reduce(function (acc, x) { var k = fn(x); acc[k] = (acc[k] || 0) + 1; return acc; }, {}); }

  function renderListingFilters() {
    var today = todayStr();
    var counts = { "전체": state.listings.length };
    LISTING_STATUSES.forEach(function (s) { counts[s] = 0; });
    state.listings.forEach(function (l) { counts[l.status] = (counts[l.status] || 0) + 1; });
    var opts = ["전체"].concat(LISTING_STATUSES);
    if (opts.indexOf(state.ui.listingFilter) < 0) state.ui.listingFilter = "전체";
    $("listing-filters").innerHTML = opts.map(function (o) {
      return '<button type="button" class="filter-chip' + (state.ui.listingFilter === o ? " on" : "") + '" data-filter="' + esc(o) + '" aria-pressed="' + (state.ui.listingFilter === o ? "true" : "false") + '">' + esc(o) + "<small>" + (counts[o] || 0) + "</small></button>";
    }).join("");
  }

  function renderListingList() {
    var q = (state.ui.listingSearch || "").trim().toLowerCase();
    var filter = state.ui.listingFilter || "전체";
    var all = state.listings.slice().reverse();
    var list = all.filter(function (l) {
      if (filter !== "전체" && l.status !== filter) return false;
      if (!q) return true;
      return [l.name, l.region, l.type, l.price, l.memo, l.status].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    $("listing-count").textContent = String(state.listings.length) + "건";
    var el = $("listing-list");
    if (!state.listings.length) {
      el.innerHTML = '<div class="empty">아직 등록된 매물이 없습니다.<br>위 입력칸에서 매물을 추가하거나 상단 <strong>[예시 데이터 불러오기]</strong>를 눌러 보세요.</div>';
      return;
    }
    if (!list.length) {
      el.innerHTML = '<div class="empty">조건에 맞는 매물이 없습니다. 검색어나 상태 필터를 바꿔 보세요.</div>';
      return;
    }
    el.innerHTML = list.map(function (l) {
      var hasD3 = state.d3.some(function (d) { return d.listingId === l.id; });
      var options = LISTING_STATUSES.map(function (s) {
        return '<option value="' + esc(s) + '"' + (l.status === s ? " selected" : "") + ">" + esc(s) + "</option>";
      }).join("");
      var meta = [l.type, l.region, l.price].filter(Boolean).join(" · ");
      var toD3 = (l.status === "계약완료" && !hasD3)
        ? '<button type="button" class="btn small" data-act="listing-to-d3">D-3 등록</button>'
        : (hasD3 ? '<span class="chip tone-accent">D-3 관리 중</span>' : "");
      return '<article class="item" data-id="' + esc(l.id) + '">' +
        '<div class="item-main">' +
          '<div class="item-title"><strong>' + esc(l.name) + '</strong><span class="chip tone-' + (STATUS_TONE[l.status] || "neutral") + '">' + esc(l.status) + "</span></div>" +
          (meta ? '<p class="item-meta">' + esc(meta) + "</p>" : "") +
          (l.memo ? '<p class="item-memo">' + esc(l.memo) + "</p>" : "") +
        "</div>" +
        '<div class="item-actions">' +
          '<select data-act="listing-status" aria-label="' + esc(l.name) + ' 상태 변경">' + options + "</select>" +
          toD3 +
          '<button type="button" class="btn small" data-act="listing-edit">수정</button>' +
          '<button type="button" class="btn small danger" data-act="listing-del">삭제</button>' +
        "</div>" +
      "</article>";
    }).join("");
  }

  function renderClientFilters() {
    var today = todayStr();
    var counts = { "전체": state.clients.length, "오늘 연락": 0, "매수": 0, "매도": 0, "전세·월세": 0, "임대": 0 };
    state.clients.forEach(function (c) {
      if (c.nextContact && c.nextContact <= today) counts["오늘 연락"]++;
      if (c.intent === "매수") counts["매수"]++;
      if (c.intent === "매도") counts["매도"]++;
      if (c.intent === "전세" || c.intent === "월세") counts["전세·월세"]++;
      if (c.intent === "임대") counts["임대"]++;
    });
    var opts = ["전체", "오늘 연락", "매수", "매도", "전세·월세", "임대"];
    if (opts.indexOf(state.ui.clientFilter) < 0) state.ui.clientFilter = "전체";
    $("client-filters").innerHTML = opts.map(function (o) {
      return '<button type="button" class="filter-chip' + (state.ui.clientFilter === o ? " on" : "") + '" data-filter="' + esc(o) + '" aria-pressed="' + (state.ui.clientFilter === o ? "true" : "false") + '">' + esc(o) + "<small>" + (counts[o] || 0) + "</small></button>";
    }).join("");
  }

  function renderClientList() {
    var today = todayStr();
    var q = (state.ui.clientSearch || "").trim().toLowerCase();
    var filter = state.ui.clientFilter || "전체";
    var all = state.clients.slice().sort(function (a, b) {
      var an = a.nextContact || "9999-12-31", bn = b.nextContact || "9999-12-31";
      return an < bn ? -1 : an > bn ? 1 : 0;
    });
    var list = all.filter(function (c) {
      if (filter === "오늘 연락") { if (!(c.nextContact && c.nextContact <= today)) return false; }
      else if (filter === "전세·월세") { if (c.intent !== "전세" && c.intent !== "월세") return false; }
      else if (filter !== "전체" && c.intent !== filter) return false;
      if (!q) return true;
      return [c.name, c.phone, c.intent, c.budget, c.memo, c.nextContact].join(" ").toLowerCase().indexOf(q) >= 0;
    });
    $("client-count").textContent = String(state.clients.length) + "명";
    var el = $("client-list");
    if (!state.clients.length) {
      el.innerHTML = '<div class="empty">아직 등록된 손님이 없습니다.<br>손님 이름·관심 유형·다음 연락일을 등록해 두면 오늘의 브리핑에 자동으로 떠오릅니다.</div>';
      return;
    }
    if (!list.length) {
      el.innerHTML = '<div class="empty">조건에 맞는 손님이 없습니다. 검색어나 필터를 바꿔 보세요.</div>';
      return;
    }
    el.innerHTML = list.map(function (c) {
      var badge = "";
      if (c.nextContact) {
        if (c.nextContact < today) badge = '<span class="chip tone-over">' + fmtShort(c.nextContact) + " · " + (-diffDays(c.nextContact, today)) + "일 지남</span>";
        else if (c.nextContact === today) badge = '<span class="chip tone-warn">오늘 연락</span>';
        else {
          var dleft = diffDays(today, c.nextContact);
          badge = '<span class="chip tone-neutral">' + fmtShort(c.nextContact) + (dleft <= 7 ? " · D-" + dleft : "") + "</span>";
        }
      }
      var tel = c.phone ? '<a class="tel" href="tel:' + esc(c.phone.replace(/[^0-9+]/g, "")) + '">' + esc(c.phone) + "</a>" : "";
      var metaParts = [];
      if (c.budget) metaParts.push("예산 " + c.budget);
      return '<article class="item" data-id="' + esc(c.id) + '">' +
        '<div class="item-main">' +
          '<div class="item-title"><strong>' + esc(c.name) + '</strong><span class="chip tone-accent">' + esc(c.intent) + "</span>" + badge + "</div>" +
          '<p class="item-meta">' + (tel || "연락처 미입력") + (metaParts.length ? " · " + esc(metaParts.join(" · ")) : "") + "</p>" +
          (c.memo ? '<p class="item-memo">' + esc(c.memo) + "</p>" : "") +
        "</div>" +
        '<div class="item-actions">' +
          '<button type="button" class="btn small" data-act="client-edit">수정</button>' +
          '<button type="button" class="btn small danger" data-act="client-del">삭제</button>' +
        "</div>" +
      "</article>";
    }).join("");
  }

  function resetListingForm() {
    editingListingId = null;
    $("listing-form").reset();
    $("listing-form").classList.remove("editing");
    $("listing-form-banner").hidden = true;
    $("listing-submit").textContent = "매물 등록";
    $("listing-cancel").hidden = true;
  }
  function resetClientForm() {
    editingClientId = null;
    $("client-form").reset();
    $("client-form").classList.remove("editing");
    $("client-form-banner").hidden = true;
    $("client-submit").textContent = "손님 등록";
    $("client-cancel").hidden = true;
  }
  function submitListing(e) {
    e.preventDefault();
    var nameEl = $("l-name");
    var name = nameEl.value.trim();
    if (!name) { toast("매물명을 입력해 주세요.", { link: false }); nameEl.focus(); return; }
    var data = {
      name: name,
      type: $("l-type").value,
      status: $("l-status").value,
      region: $("l-region").value.trim(),
      price: $("l-price").value.trim(),
      memo: $("l-memo").value.trim()
    };
    if (editingListingId) {
      var l = state.listings.find(function (x) { return x.id === editingListingId; });
      if (l) Object.assign(l, data);
      resetListingForm();
      save(); renderAll();
      toast("매물 정보를 수정했습니다.");
      return;
    }
    state.listings.push(Object.assign({ id: uid(), createdAt: new Date().toISOString() }, data));
    resetListingForm();
    save(); renderAll();
    toast("매물을 등록했습니다.");
  }
  function startEditListing(id) {
    var l = state.listings.find(function (x) { return x.id === id; });
    if (!l) return;
    editingListingId = id;
    $("l-name").value = l.name;
    $("l-type").value = l.type;
    $("l-status").value = l.status;
    $("l-region").value = l.region;
    $("l-price").value = l.price;
    $("l-memo").value = l.memo;
    $("listing-form").classList.add("editing");
    var b = $("listing-form-banner");
    b.textContent = "수정 중: " + l.name;
    b.hidden = false;
    $("listing-submit").textContent = "수정 저장";
    $("listing-cancel").hidden = false;
    $("listing-form").scrollIntoView({ behavior: "smooth", block: "nearest" });
    $("l-name").focus();
  }
  function submitClient(e) {
    e.preventDefault();
    var nameEl = $("c-name");
    var name = nameEl.value.trim();
    if (!name) { toast("손님 이름 또는 호칭을 입력해 주세요.", { link: false }); nameEl.focus(); return; }
    var next = $("c-next").value;
    var data = {
      name: name,
      phone: $("c-phone").value.trim(),
      intent: $("c-intent").value,
      budget: $("c-budget").value.trim(),
      nextContact: isValidYmd(next) ? next : "",
      memo: $("c-memo").value.trim()
    };
    if (editingClientId) {
      var c = state.clients.find(function (x) { return x.id === editingClientId; });
      if (c) Object.assign(c, data);
      resetClientForm();
      save(); renderAll();
      toast("손님 정보를 수정했습니다.");
      return;
    }
    state.clients.push(Object.assign({ id: uid(), createdAt: new Date().toISOString() }, data));
    resetClientForm();
    save(); renderAll();
    toast("손님을 등록했습니다.");
  }
  function startEditClient(id) {
    var c = state.clients.find(function (x) { return x.id === id; });
    if (!c) return;
    editingClientId = id;
    $("c-name").value = c.name;
    $("c-phone").value = c.phone;
    $("c-intent").value = c.intent;
    $("c-budget").value = c.budget;
    $("c-next").value = c.nextContact || "";
    $("c-memo").value = c.memo;
    $("client-form").classList.add("editing");
    var b = $("client-form-banner");
    b.textContent = "수정 중: " + c.name;
    b.hidden = false;
    $("client-submit").textContent = "수정 저장";
    $("client-cancel").hidden = false;
    $("client-form").scrollIntoView({ behavior: "smooth", block: "nearest" });
    $("c-name").focus();
  }

  function startD3FromListing(id, quiet) {
    var l = state.listings.find(function (x) { return x.id === id; });
    if (!l) return;
    setTab("d3");
    $("d3-listing").value = id;
    $("d3-name").value = l.name;
    if (!isValidYmd($("d3-notified").value)) $("d3-notified").value = todayStr();
    $("d3-notified").focus();
    if (!quiet) toast("'" + l.name + "' 매물의 계약완료 통보일을 확인하고 [D-3 등록]을 눌러 주세요.", { link: false });
  }

  /* ------------------------------------------------------------------------
     12. ④ 문구 3초 생성기
     ------------------------------------------------------------------------ */
  function readWriterForm() {
    var w = defaultWriter();
    document.querySelectorAll("[data-w]").forEach(function (el) {
      var k = el.getAttribute("data-w");
      if (k in w) w[k] = el.value;
    });
    return w;
  }
  function applyWriterForm(w) {
    document.querySelectorAll("[data-w]").forEach(function (el) {
      var k = el.getAttribute("data-w");
      if (k in w) el.value = w[k] || "";
    });
    $("writer-footer").checked = !!state.ui.writerFooter;
  }
  function splitPoints(points) {
    return String(points || "").split(/[\n,，、/·]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function buildMessages(w) {
    var name = String(w.name || "").trim();
    var type = w.type || "매매";
    var region = String(w.region || "").trim();
    var price = String(w.price || "").trim();
    var area = String(w.area || "").trim();
    var customer = String(w.customer || "").trim();
    var contact = String(w.contact || "").trim();
    var platform = String(w.platform || "").trim();
    var pointsList = splitPoints(w.points);

    if (!name) {
      return {
        empty: true,
        sms: "매물명을 입력하면 손님 안내 문자가 여기에 만들어집니다.\n\n예: 별내동 ○○아파트 84㎡ · 매매 · 8억 5,000만 · 남향, 즉시 입주 가능",
        promo: "매물명을 입력하면 네이버 블로그·당근 홍보 초안이 여기에 만들어집니다.\n\n예: [별내동 ○○아파트 84㎡] 매매 매물 안내 + 포인트 + 해시태그",
        remove: "매물명을 입력하면 거래완료 광고 삭제 요청 문자가 여기에 만들어집니다.\n\n예: 네이버부동산·직방 담당자님께 보내는 거래완료 매물 광고 내림 요청"
      };
    }

    // 1) 손님 안내 문자
    var c = customer ? (/님$/.test(customer) ? customer : customer + " 고객님") : "고객님";
    var smsLines = [];
    smsLines.push(c + ", 안녕하세요. 문의 주신 " + name + " 매물 안내드립니다.");
    smsLines.push("");
    var facts = [];
    if (region) facts.push("· 위치: " + region);
    facts.push("· 거래: " + type + (price ? " " + price : ""));
    if (area) facts.push("· 면적: " + area);
    if (pointsList.length) facts.push("· 포인트: " + pointsList.join(" / "));
    smsLines = smsLines.concat(facts);
    smsLines.push("");
    smsLines.push("현장 확인 원하시면 편한 시간 말씀해 주세요. 일정 맞춰 바로 안내드리겠습니다.");
    if (contact) smsLines.push(contact);
    var sms = smsLines.join("\n").trim();

    // 2) 네이버 블로그 / 당근 홍보 초안
    var promoLines = [];
    promoLines.push("[" + (region ? region + " " : "") + name + "] " + type + " 매물 안내");
    promoLines.push("");
    if (pointsList.length) {
      pointsList.forEach(function (p) { promoLines.push("✔ " + p); });
      promoLines.push("");
    }
    var pfacts = [];
    if (area) pfacts.push("· 면적: " + area);
    if (price) pfacts.push("· 가격: " + type + " " + price);
    if (region) pfacts.push("· 위치: " + region);
    if (pfacts.length) {
      promoLines = promoLines.concat(pfacts);
      promoLines.push("");
    }
    promoLines.push("실거래와 현장 확인 자료를 바탕으로 조건을 꼼꼼히 안내드립니다.");
    promoLines.push("궁금한 점은 댓글·쪽지·전화로 편하게 문의해 주세요.");
    if (contact) promoLines.push(contact);
    promoLines.push("");
    var regionTags = region.split(/\s+/).filter(Boolean).map(function (t) {
      return "#" + t.replace(/[^\w가-힣]/g, "");
    }).filter(function (t) { return t.length > 1; });
    var typeTag = { "매매": "#매매", "전세": "#전세", "월세": "#월세", "상가·상업용": "#상가" }[type] || "";
    var tags = ["#부동산", typeTag].concat(regionTags).filter(Boolean);
    promoLines.push(tags.join(" "));
    var promo = promoLines.join("\n").trim();

    // 3) 거래완료 광고 삭제 요청 문자
    var rmLines = [];
    rmLines.push((platform ? platform + " 담당자님, 안녕하세요." : "안녕하세요.") + " " + name + (region ? "(" + region + ")" : "") + " " + type + " 매물이 거래완료되어 표시·광고 삭제를 요청드립니다.");
    rmLines.push("");
    rmLines.push("· 매물: " + name);
    if (region) rmLines.push("· 위치: " + region);
    rmLines.push("· 거래유형: " + type + (price ? " " + price : ""));
    rmLines.push("· 요청일: " + fmtLongKo(todayStr()));
    rmLines.push("· 요청 사항: 광고 내림 처리('계약완료' 문구만 남기는 것이 아닌 광고 삭제)");
    rmLines.push("");
    rmLines.push("계약이 체결된 매물은 통보 후 3일 이내 광고를 삭제해야 하는 기준이 있으니 오늘 중 처리 부탁드립니다. 삭제 완료되면 회신 주시면 감사하겠습니다.");
    if (contact) rmLines.push(contact);
    var remove = rmLines.join("\n").trim();

    return { empty: false, sms: sms, promo: promo, remove: remove };
  }
  /* ------------------------------------------------------------------------
     12-1. CP사 「매물 특징」·「매물 설명」 생성 + 표시광고법 주의 표현 경고
     - 100% 브라우저 로컬 규칙 기반(서버 전송·AI 없음)
     - 매물 특징: CP사 입력칸 기준 40자, 3가지 성향으로 추천
     ------------------------------------------------------------------------ */
  var CP_FEATURE_MAX = 40;
  var AD_CONCERN_WORDS = ["최저가", "최고급", "무조건", "100%", "확실한 수익", "원금 보장", "무위험", "보장", "대박", "급등", "역대급", "절대"];
  function findAdConcerns(text) {
    var lower = String(text || "").toLowerCase();
    var found = [];
    AD_CONCERN_WORDS.forEach(function (w) {
      if (lower.indexOf(w.toLowerCase()) >= 0) found.push(w);
    });
    // "원금 보장"이 잡히면 그 안에 포함된 "보장" 같은 짧은 단어는 따로 표시하지 않음
    return found.filter(function (w) {
      return !found.some(function (o) { return o !== w && o.length > w.length && o.toLowerCase().indexOf(w.toLowerCase()) >= 0; });
    });
  }
  function shortAreaText(a) {
    var s = String(a || "").trim();
    if (!s) return "";
    return s.replace(/m2|m²/gi, "㎡").replace(/^(전\s*용|공\s*급|계\s*약)\s*(면\s*적)?\s*/i, "").replace(/\s+/g, " ").trim();
  }
  function shortRegionText(r) {
    var s = String(r || "").trim();
    if (!s) return "";
    var parts = s.split(/\s+/);
    return parts[parts.length - 1];
  }
  function cpJoin(parts, max, sep) {
    max = max || CP_FEATURE_MAX;
    sep = sep == null ? " " : sep;
    var out = "";
    (parts || []).forEach(function (p) {
      p = String(p == null ? "" : p).trim();
      if (!p) return;
      var next = out ? out + sep + p : p;
      if (Array.from(next).length > max) return;
      out = next;
    });
    return out;
  }
  function classifyCpPoint(p) {
    var s = String(p || "").trim();
    if (!s) return "other";
    if (/(역세권|초역세권|도보|차량\s*\d|버스|학군|학세권|학교|초등|중학교|고등학교|공원|마트|백화점|병원|대로|IC|고속|터미널|상권|학원|신도시|개발|호재)/.test(s) || /역$/.test(s)) return "loc";
    if (/(남향|남동향|남서향|동향|서향|북향|채광|조망|올수리|올\s*수리|확장|신축|리모델링|에어컨|조용|구조|방\s*\d|욕실|베란다|테라스|복층|주거)/.test(s)) return "res";
    if (/(즉시|입주|협의|주차|반려|애견|대출|특약)/.test(s)) return "move";
    return "other";
  }
  function buildCpContent(w) {
    var name = String(w.name || "").trim();
    if (!name) return { empty: true, features: [], desc: "" };
    var type = w.type || "매매";
    var region = String(w.region || "").trim();
    var price = String(w.price || "").trim();
    var areaFull = String(w.area || "").trim();
    var area = shortAreaText(w.area);
    var floor = String(w.floor || "").trim();
    var extra = String(w.extra || "").trim();
    var contact = String(w.contact || "").trim();
    var points = splitPoints(w.points);
    var buckets = { loc: [], res: [], move: [], other: [] };
    points.forEach(function (p) { buckets[classifyCpPoint(p)].push(p); });
    var locPts = buckets.loc, resPts = buckets.res, movePts = buckets.move, otherPts = buckets.other;
    var locShort = shortRegionText(region);
    var typePrice = price ? [type, price].join(" ") : "";
    var hasDetail = !!(area || floor || price || points.length || region || extra);
    // 층·향에 이미 들어 있는 표현("12층 남향"과 "남향")은 중복으로 넣지 않음
    var pointsText = points.filter(function (p) { return !(floor && floor.indexOf(p) >= 0); });
    var textBuckets = { loc: [], res: [], move: [], other: [] };
    pointsText.forEach(function (p) { textBuckets[classifyCpPoint(p)].push(p); });
    var tLoc = textBuckets.loc, tRes = textBuckets.res, tMove = textBuckets.move, tOther = textBuckets.other;

    // 1) 실거주 강조형: 층·향·면적 → 내부/컨디션 → 입주 → 입지 → 실거주 추천
    var a = hasDetail ? cpJoin([floor, area].concat(tRes, tMove, tLoc, tOther, ["실거주 추천"])) : "";
    if (!a || a === "실거주 추천") {
      var altA = cpJoin([name, "실거주 추천"]);
      a = (altA && altA !== "실거주 추천") ? altA : name;
    }

    // 2) 조건·입지 강조형: 지역 → 입지 → 거래·가격 → 입주 조건 → 기타 → 층·면적
    var b = cpJoin([locShort].concat(tLoc, [typePrice], tMove, tOther, tRes, [floor, area]));
    if (!b) b = hasDetail ? cpJoin([locShort, typePrice, area, floor]) : name;
    if (!b) b = name;

    // 3) 깔끔 요약형: 거래·가격 · 면적 · 층·향 · 포인트
    var c = cpJoin([typePrice, area, floor].concat(pointsText.slice(0, 3)), CP_FEATURE_MAX, " · ");
    if (!c) c = name;

    var features = [
      { key: "resident", label: "실거주 강조형", hint: "층·향·컨디션을 앞에 둔 실거주용", text: a },
      { key: "location", label: "조건·입지 강조형", hint: "지역·입지·가격·입주 조건 중심", text: b },
      { key: "summary", label: "깔끔 요약형", hint: "거래·가격·면적·층을 한 줄 요약", text: c }
    ];

    // 매물 설명 — 깔끔한 5단 구성
    var L = [];
    L.push("■ 핵심 요약");
    L.push("· 매물: " + name + (region ? " (" + region + ")" : ""));
    L.push("· 거래: " + type + (price ? " " + price : ""));
    if (areaFull || floor) L.push("· 면적·층: " + [areaFull || area, floor].filter(Boolean).join(" · "));
    if (points.length) L.push("· 주요 특징: " + points.join(", "));
    L.push("");
    L.push("■ 위치·교통");
    L.push("· 위치: " + (region || "현장 확인 후 안내드립니다."));
    L.push("· 교통·생활: " + (locPts.length ? locPts.join(", ") + " — 실제 이동 거리와 소요 시간은 현장 기준으로 확인해 드립니다." : "대중교통과 주요 생활 시설 접근성은 현장 확인 후 안내드립니다."));
    L.push("");
    L.push("■ 내부 상태·옵션");
    L.push("· 상태·특징: " + (resPts.length ? resPts.join(", ") : "수리·확장 등 현재 상태는 현장 확인 후 안내드립니다."));
    L.push("· 옵션·주차: " + (extra ? extra : (movePts.length ? movePts.join(", ") : "기본 옵션과 주차 가능 여부는 소유자·임대인 확인 후 안내드립니다.")));
    L.push("");
    L.push("■ 입주·거래 조건");
    L.push("· 거래 유형: " + type + (price ? " / " + price : ""));
    L.push("· 입주: " + (movePts.length ? movePts.join(", ") : "입주 가능일은 협의 가능합니다."));
    L.push("· 계약·중개보수: 계약 조건과 법정 중개보수 요율은 상담 시 안내드립니다.");
    L.push("");
    L.push("■ 확인 사항·안내");
    L.push("· 기재된 정보는 소유자·임대인 제공 정보로, 사정에 따라 변경될 수 있습니다.");
    L.push("· 현장 방문 시 실제 구조·수리 상태·시설을 직접 확인해 주세요.");
    L.push("· 계약 전 등기부등본·건축물대장 등 권리관계 확인을 권장합니다.");
    if (contact) { L.push(""); L.push("문의: " + contact); }

    return { empty: false, features: features, desc: L.join("\n") };
  }
  function renderAdWarnEl(el, concerns) {
    if (!el) return;
    if (!concerns || !concerns.length) { el.hidden = true; el.innerHTML = ""; return; }
    el.innerHTML = '<span class="ad-warn-tag">주의</span><span>감지된 표현: <strong>' + esc(concerns.join(", ")) + "</strong> — 객관적 사실·근거 있는 표현으로 다듬어 주세요.</span>";
    el.hidden = false;
  }
  function cpOutHTML(cp) {
    if (cp.empty) {
      return '<div class="empty">매물명을 입력하면 CP사 프로그램에 붙여넣을 <strong>매물 특징 3가지</strong>와 <strong>매물 설명</strong>이 여기에 만들어집니다.<br>문자·카톡을 붙여넣어 자동으로 채워 보세요.</div>';
    }
    var featHtml = cp.features.map(function (f, i) {
      var len = Array.from(f.text).length;
      var over = len > CP_FEATURE_MAX;
      return '<div class="cp-feature" data-cp-feature="' + i + '">' +
          '<div class="cp-feature-top"><span class="cp-style">' + esc(f.label) + '</span>' +
            '<span class="cp-count' + (over ? " over" : "") + '" data-cp-count="' + i + '"' + (over ? ' data-over="1"' : "") + '>' + len + "/" + CP_FEATURE_MAX + '자</span></div>' +
          '<p class="cp-feature-text" data-cp-text="' + i + '">' + esc(f.text) + '</p>' +
          '<div class="cp-feature-foot"><span class="hint">' + esc(f.hint) + '</span>' +
            '<button type="button" class="btn small" data-copy-feature="' + i + '">복사</button></div>' +
        '</div>';
    }).join("");
    var descChars = cp.desc.replace(/\n/g, "").length;
    return '<div class="cp-head"><h3>CP사 「매물 특징」 3가지 추천</h3><span class="hint">40자 기준</span></div>' +
      '<div class="cp-features">' + featHtml + '</div>' +
      '<div class="cp-desc-block">' +
        '<div class="cp-head"><h3>CP사 「매물 설명」</h3><span class="cp-style" id="cp-desc-count">' + descChars.toLocaleString("ko-KR") + '자</span></div>' +
        '<pre class="cp-desc-text" id="cp-desc-text" tabindex="0" aria-live="polite">' + esc(cp.desc) + '</pre>' +
        '<div class="cp-desc-foot"><span class="hint">5단 구성 · 규칙 기반 로컬 생성</span><button type="button" class="btn small" id="cp-desc-copy">복사</button></div>' +
      '</div>';
  }

  function currentWriterText() {
    var w = readWriterForm();
    var msgs = buildMessages(w);
    var key = state.ui.writerTab || "sms";
    var text = msgs[key] || msgs.sms;
    if (!msgs.empty && state.ui.writerFooter) text += FOOTER_LINK;
    return { text: text, empty: !!msgs.empty, key: key };
  }
  function renderWriterOut() {
    if (!state.ui.writer) state.ui.writer = defaultWriter();
    var w = readWriterForm();
    var key = state.ui.writerTab || "sms";
    if (["sms", "promo", "remove", "cp"].indexOf(key) < 0) key = "sms";
    document.querySelectorAll(".out-tab").forEach(function (btn) {
      var on = btn.getAttribute("data-out") === key;
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    var isCp = key === "cp";
    var textEl = $("writer-text");
    var cpEl = $("cp-out");
    var outMeta = document.querySelector(".writer-out .out-meta");
    var switchRow = document.querySelector(".writer-out .switch-row");
    var footHint = document.querySelector(".writer-out .writer-footer-hint");
    textEl.hidden = isCp;
    outMeta.hidden = isCp;
    if (switchRow) switchRow.hidden = isCp;
    if (footHint) footHint.hidden = isCp;
    cpEl.hidden = !isCp;

    // 입력한 표현에서 표시광고법·허위과장 주의 표현을 먼저 검사
    var inputConcerns = findAdConcerns([w.name, w.points, w.floor, w.extra].join(" "));
    renderAdWarnEl($("w-points-warn"), inputConcerns);

    var outConcerns = [];
    if (isCp) {
      var cp = buildCpContent(w);
      cpEl.innerHTML = cpOutHTML(cp);
      if (!cp.empty) {
        var cpText = cp.features.map(function (f) { return f.text; }).join(" ") + " " + cp.desc;
        outConcerns = findAdConcerns(cpText);
      }
    } else {
      var msgs = buildMessages(w);
      var text = msgs[key] || msgs.sms;
      if (!msgs.empty && state.ui.writerFooter) text += FOOTER_LINK;
      textEl.textContent = text;
      textEl.classList.toggle("placeholder", !!msgs.empty);
      var chars = text.replace(/\n/g, "").length;
      var bytes = eucKrBytes(text);
      var countEl = $("writer-count");
      if (msgs.empty) countEl.textContent = "매물명을 입력해 주세요";
      else if (key === "promo") countEl.textContent = chars.toLocaleString("ko-KR") + "자 (공백 제외) · 추천 해시태그 포함";
      else countEl.textContent = chars.toLocaleString("ko-KR") + "자 · 약 " + bytes.toLocaleString("ko-KR") + "바이트 · " + (bytes <= 90 ? "SMS 1건" : "LMS 발송");
      $("writer-copy").disabled = !!msgs.empty;
      if (!msgs.empty) outConcerns = findAdConcerns(text);
    }

    // 입력·결과 어느 쪽에서든 감지되면 결과 아래에 경고 배지 표시
    var merged = inputConcerns.slice();
    outConcerns.forEach(function (x) { if (merged.indexOf(x) < 0) merged.push(x); });
    renderAdWarnEl($("writer-ad-warn"), merged);
  }
  function onWriterInput() {
    state.ui.writer = readWriterForm();
    save();
    renderWriterOut();
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "0";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function onWriterCopy() {
    var out = currentWriterText();
    if (out.empty) { toast("매물명을 먼저 입력해 주세요.", { link: false }); $("w-name").focus(); return; }
    copyText(out.text).then(function (ok) {
      if (!ok) { toast("복사가 막혔습니다. 문구 상자를 길게 눌러 직접 복사해 주세요.", { link: false }); return; }
      trackEvent("copy_template", { type: out.key, footer: !!state.ui.writerFooter, chars: out.text.length });
      toast("문구를 복사했습니다. 붙여넣기만 하면 됩니다.");
    });
  }
  function onCpOutClick(e) {
    var featBtn = e.target.closest ? e.target.closest("[data-copy-feature]") : null;
    var descBtn = e.target.closest ? e.target.closest("#cp-desc-copy") : null;
    if (!featBtn && !descBtn) return;
    var cp = buildCpContent(readWriterForm());
    if (cp.empty) { toast("매물명을 먼저 입력해 주세요.", { link: false }); $("w-name").focus(); return; }
    if (featBtn) {
      var idx = Number(featBtn.getAttribute("data-copy-feature"));
      var f = cp.features[idx];
      if (!f) return;
      var len = Array.from(f.text).length;
      copyText(f.text).then(function (ok) {
        if (!ok) { toast("복사가 막혔습니다. 문구를 길게 눌러 직접 복사해 주세요.", { link: false }); return; }
        trackEvent("copy_template", { type: "cp_feature", index: idx, chars: len, over: len > CP_FEATURE_MAX });
        if (len > CP_FEATURE_MAX) toast("매물 특징을 복사했습니다. 40자가 넘어 " + (len - CP_FEATURE_MAX) + "자 잘릴 수 있으니 짧게 다듬어 보세요.", { link: false });
        else toast("매물 특징(" + f.label + ")을 복사했습니다. CP사 프로그램에 붙여넣으세요.");
      });
      return;
    }
    copyText(cp.desc).then(function (ok) {
      if (!ok) { toast("복사가 막혔습니다. 문구 상자를 길게 눌러 직접 복사해 주세요.", { link: false }); return; }
      trackEvent("copy_template", { type: "cp_desc", chars: cp.desc.length });
      toast("매물 설명을 복사했습니다. CP사 프로그램에 붙여넣으세요.");
    });
  }
  function clearWriter() {
    state.ui.writer = defaultWriter();
    applyWriterForm(state.ui.writer);
    save();
    renderWriterOut();
    $("w-name").focus();
  }

  /* ------------------------------------------------------------------------
     12-2. 문자·카톡 붙여넣기 → 자동 입력 (100% 로컬 규칙 기반 추출)
     - 거래유형 · 금액 · 면적 · 층수/향 · 연락처 · 매물명/지역 · 특징 키워드
     ------------------------------------------------------------------------ */
  var PASTE_TYPES = { "매매": "매매", "전세": "전세", "월세": "월세", "반전세": "월세", "상가": "상가·상업용", "상업용": "상가·상업용", "상가·상업용": "상가·상업용" };
  var PASTE_DIRECTION = /^(남향|남동향|남서향|동향|서향|북향|북동향|북서향)$/;
  var PASTE_FLOOR = /^(초고층|고층|중층|저층)$/;

  function parseAmountMan(s) {
    s = String(s || "").replace(/만원/g, "만").replace(/원/g, "").replace(/[,\s]/g, "");
    if (!s) return null;
    var total = 0, matched = false;
    var eok = s.match(/(\d+(?:\.\d+)?)억/g);
    if (eok) {
      eok.forEach(function (x) { total += parseFloat(x) * 10000; });
      matched = true;
      s = s.replace(/\d+(?:\.\d+)?억/g, "");
    }
    var cheon = s.match(/(\d+(?:\.\d+)?)천/);
    if (cheon) { total += parseFloat(cheon[1]) * 1000; matched = true; s = s.replace(cheon[0], ""); }
    var man = s.match(/(\d+(?:\.\d+)?)만/);
    if (man) { total += parseFloat(man[1]); matched = true; s = s.replace(man[0], ""); }
    var rest = s.match(/\d+(?:\.\d+)?/);
    if (rest) {
      if (!matched) { total += parseFloat(rest[0]); matched = true; }
      else total += parseFloat(rest[0]); // "5억5000"의 꼬리 숫자 → 만원 단위
    }
    return matched ? Math.round(total) : null;
  }
  function fmtMan(n) {
    n = Math.round(n);
    if (!isFinite(n) || n <= 0) return "";
    var eok = Math.floor(n / 10000);
    var man = n % 10000;
    var out = "";
    if (eok > 0) out += eok + "억";
    if (man > 0) out += (out ? " " : "") + man.toLocaleString("ko-KR") + "만";
    return out;
  }
  function normalizePastedPrice(tokens) {
    var raw = tokens.join(" ").trim();
    var joined = raw.replace(/\s+/g, "");
    // 월세: 보증금 3000/월 95 · 3000/100 · 월세 500/30 · 보증금 3000 월 95
    var m = joined.match(/^(?:월세|보증금|보)?(\d[\d,.]*(?:억|만|천)?)[\/·](?:월)?(\d[\d,.]*(?:억|만|천)?)(?:만)?$/);
    if (!m) m = joined.match(/^(?:보증금|보)?(\d[\d,.]*(?:억|만|천)?)월(\d[\d,.]*(?:억|만|천)?)(?:만)?$/);
    if (m) {
      var dep = parseAmountMan(m[1]);
      var mon = parseAmountMan(m[2]);
      if (dep != null && mon != null) {
        var depTxt = dep >= 10000 ? fmtMan(dep) : dep.toLocaleString("ko-KR");
        return { text: "보증금 " + depTxt + " / 월 " + mon.toLocaleString("ko-KR"), kind: "monthly" };
      }
    }
    var m3 = joined.match(/^(?:월세|월)(\d[\d,.]*)(?:만)?$/);
    if (m3) return { text: "월 " + Number(m3[1].replace(/,/g, "")).toLocaleString("ko-KR"), kind: "monthly" };
    var cleaned = joined.replace(/^(?:매매가|전세가|매매|전세|가격)/, "").replace(/^(?:보증금|보)/, "");
    var amt = parseAmountMan(cleaned);
    if (amt != null) return { text: fmtMan(amt), kind: "amount" };
    return { text: raw.replace(/\s+/g, " "), kind: "" };
  }
  function isPastePriceStart(tok) { return /^(?:보증금|보|월세|월|매매가|전세가|가격)$/.test(tok); }
  function isPastePriceToken(tok) {
    if (/^\d[\d,.]*(?:억|만|천)(?:\d[\d,.]*(?:억|만|천)?)?(?:원|만원)?$/.test(tok)) return true;
    if (/^(?:보증금|보|월세|월)?\d[\d,.]*[\/·](?:월)?\d[\d,.]*(?:만)?$/.test(tok)) return true;
    if (/^\d[\d,.]*\/(?:월)?$/.test(tok)) return true;
    if (/^(?:월|보증금|보|월세)\d[\d,.]*$/.test(tok)) return true;
    return false;
  }
  function parseListingText(text) {
    var raw = String(text || "").replace(/\u00a0/g, " ").trim();
    var res = { name: "", region: "", type: "", price: "", area: "", floor: "", points: [], phone: "", kind: "" };
    if (!raw) return res;

    // 연락처는 먼저 분리해 보존
    var phoneM = raw.match(/(01[016789])[-.\s]?(\d{3,4})[-.\s]?(\d{4})/);
    if (phoneM) {
      res.phone = phoneM[1] + "-" + phoneM[2] + "-" + phoneM[3];
      raw = raw.replace(phoneM[0], " ");
    }
    var tokens = raw.split(/[\s,]+/).map(function (t) { return t.replace(/^[·•\-]+|[·•\-]+$/g, "").trim(); }).filter(Boolean);
    var nameTokens = [], featureTokens = [], areaParts = [], floorParts = [], dirParts = [], priceTokens = [];
    var inPrice = false, nameLocked = false;

    function closePrice() {
      if (!priceTokens.length) { inPrice = false; return; }
      var norm = normalizePastedPrice(priceTokens);
      if (norm.text) { res.price = norm.text; res.kind = norm.kind; }
      priceTokens = [];
      inPrice = false;
    }

    tokens.forEach(function (tok) {
      // 면적: 34평(84㎡) · 84.96㎡ · 59m2
      var areaMatches = tok.match(/\d{2,3}(?:\.\d+)?\s*(?:평|㎡|m2|m²)/gi);
      if (areaMatches) {
        areaMatches.forEach(function (a) {
          var norm = a.replace(/\s+/g, "").replace(/m2|m²/gi, "㎡");
          if (areaParts.indexOf(norm) < 0) areaParts.push(norm);
        });
        closePrice(); nameLocked = true; return;
      }
      // 층수·향
      var fl = tok.match(/^(\d{1,3})\s*층$/);
      if (fl) { var ftxt = fl[1] + "층"; if (floorParts.indexOf(ftxt) < 0) floorParts.push(ftxt); closePrice(); nameLocked = true; return; }
      if (PASTE_FLOOR.test(tok)) { if (floorParts.indexOf(tok) < 0) floorParts.push(tok); closePrice(); nameLocked = true; return; }
      if (PASTE_DIRECTION.test(tok)) { if (dirParts.indexOf(tok) < 0) dirParts.push(tok); closePrice(); nameLocked = true; return; }
      // 거래 유형
      if (PASTE_TYPES[tok]) {
        res.type = PASTE_TYPES[tok];
        if (inPrice) closePrice();
        nameLocked = true;
        return;
      }
      // 금액
      if (inPrice) {
        if (isPastePriceToken(tok) || /^\d[\d,.]*$/.test(tok)) { priceTokens.push(tok); return; }
        closePrice();
      }
      if (isPastePriceStart(tok) || isPastePriceToken(tok)) {
        if (priceTokens.length) closePrice();
        priceTokens.push(tok);
        inPrice = true;
        nameLocked = true;
        return;
      }
      // 앞부분 → 매물명, 주소가 이후 → 특징
      if (!nameLocked) nameTokens.push(tok);
      else if (featureTokens.indexOf(tok) < 0) featureTokens.push(tok);
    });
    closePrice();

    if (!res.type && res.kind === "monthly") res.type = "월세";

    // 매물명 안에서 지역(시/군/구/읍/면/동/리) 앞부분 추출
    var regionRe = /^[가-힣]{2,}(?:시|군|구|읍|면|동|리)$/;
    var regionToks = [];
    for (var i = 0; i < nameTokens.length; i++) {
      var nt = nameTokens[i];
      if (regionRe.test(nt) && !/도시$/.test(nt)) {
        regionToks.push(nt);
        if (!/시$/.test(nt)) break;
      } else break;
    }
    if (!regionToks.length) {
      nameTokens.some(function (nt) { if (regionRe.test(nt) && !/도시$/.test(nt)) { regionToks.push(nt); return true; } return false; });
    }
    res.region = regionToks.join(" ");
    res.name = nameTokens.join(" ");

    // 면적 표기: 평과 ㎡가 함께 있으면 "34평 (84㎡)"
    if (areaParts.length) {
      var pyeong = areaParts.filter(function (x) { return /평$/.test(x); });
      var meter = areaParts.filter(function (x) { return /㎡$/.test(x); });
      res.area = (pyeong.length && meter.length) ? (pyeong[0] + " (" + meter[0] + ")") : areaParts.join(" ");
    }
    res.floor = floorParts.concat(dirParts).join(" ");

    // 특징 토큰 다듬기 (도보 5분 · 즉시 입주 · 시스템 에어컨 등 묶어 주기)
    var merged = [];
    for (var k = 0; k < featureTokens.length; k++) {
      var cur = featureTokens[k], nx = featureTokens[k + 1];
      if (nx && /^(도보|차량|버스)$/.test(cur) && /^\d+\s*(분|시간)/.test(nx)) { merged.push(cur + " " + nx); k++; continue; }
      if (nx && /^(즉시|입주)$/.test(cur) && /^(입주|협의)$/.test(nx)) { merged.push(cur === "즉시" ? "즉시입주" : cur + " " + nx); k++; continue; }
      if (nx && /^(시스템|올)$/.test(cur) && /^(에어컨|수리)$/.test(nx)) { merged.push(cur + nx); k++; continue; }
      merged.push(cur);
    }
    res.points = merged;
    return res;
  }
  function pasteSummaryText(labels, tail) {
    if (!labels.length) return "";
    return labels.join("·") + " " + labels.length + "개 항목을 채웠어요" + (tail ? ". " + tail : "");
  }
  function applyPasteToLedger() {
    var ta = $("paste-ledger-text");
    var raw = ta ? ta.value : "";
    var resEl = $("paste-ledger-result");
    if (!raw.trim()) {
      if (resEl) { resEl.className = "paste-result warn"; resEl.textContent = "붙여넣은 문자가 비어 있습니다."; }
      toast("붙여넣은 문자가 비어 있습니다.", { link: false }); return;
    }
    var r = parseListingText(raw);
    var filled = [], memos = [];
    if (r.name) { $("l-name").value = r.name; filled.push("매물명"); }
    if (r.region) { $("l-region").value = r.region; filled.push("지역"); }
    if (r.type && ["매매", "전세", "월세", "상가·상업용"].indexOf(r.type) >= 0) { $("l-type").value = r.type; filled.push("거래유형"); }
    if (r.price) { $("l-price").value = r.price; filled.push("금액"); }
    if (r.area) { memos.push("면적 " + r.area); filled.push("면적"); }
    if (r.floor) { memos.push(r.floor); filled.push("층수"); }
    if (r.points.length) { memos.push(r.points.join(", ")); filled.push("특징"); }
    if (r.phone) { memos.push("연락처 " + r.phone); filled.push("연락처"); }
    if (memos.length) $("l-memo").value = memos.join(" · ").slice(0, 200);
    if (!filled.length) {
      var fail = "추출한 항목이 없어요. 거래유형·금액·면적이 들어간 문장을 붙여넣어 보세요.";
      if (resEl) { resEl.className = "paste-result warn"; resEl.textContent = fail; }
      toast(fail, { link: false }); return;
    }
    var summary = pasteSummaryText(filled, "수정 후 저장하세요");
    if (resEl) { resEl.className = "paste-result ok"; resEl.textContent = summary + (r.phone ? " (연락처는 메모에 보관)" : ""); }
    trackEvent("smart_paste", { target: "ledger", count: filled.length });
    toast(summary);
  }
  function applyPasteToWriter() {
    var ta = $("paste-writer-text");
    var raw = ta ? ta.value : "";
    var resEl = $("paste-writer-result");
    if (!raw.trim()) {
      if (resEl) { resEl.className = "paste-result warn"; resEl.textContent = "붙여넣은 문자가 비어 있습니다."; }
      toast("붙여넣은 문자가 비어 있습니다.", { link: false }); return;
    }
    var r = parseListingText(raw);
    var filled = [];
    if (r.name) { $("w-name").value = r.name; filled.push("매물명"); }
    if (r.region) { $("w-region").value = r.region; filled.push("지역"); }
    if (r.type && WRITER_TYPES.indexOf(r.type) >= 0) { $("w-type").value = r.type; filled.push("거래유형"); }
    if (r.price) { $("w-price").value = r.price; filled.push("금액"); }
    if (r.area) { $("w-area").value = r.area; filled.push("면적"); }
    if (r.floor) { $("w-floor").value = r.floor; filled.push("층수"); }
    if (r.points.length) { $("w-points").value = r.points.join(", "); filled.push("특징"); }
    if (!filled.length) {
      var fail = "추출한 항목이 없어요. 거래유형·금액·면적이 들어간 문장을 붙여넣어 보세요.";
      if (resEl) { resEl.className = "paste-result warn"; resEl.textContent = fail; }
      toast(fail, { link: false }); return;
    }
    onWriterInput(); // 상태 저장 + 결과 즉시 갱신
    var summary = pasteSummaryText(filled, "수정 후 저장하세요");
    if (resEl) {
      resEl.className = "paste-result ok";
      resEl.textContent = summary + (r.phone ? " · 감지된 연락처 " + r.phone + "는 담당 연락처와 섞이지 않게 입력칸에 넣지 않았어요" : "");
    }
    trackEvent("smart_paste", { target: "writer", count: filled.length });
    toast(summary);
  }

  /* ------------------------------------------------------------------------
     13. 데이터 도구 — 예시 / 백업 / 복원 / CSV / 공유
     ------------------------------------------------------------------------ */
  function buildSampleState() {
    var today = todayStr();
    var s = defaultState();
    var L = [
      { name: "별내동 ○○아파트 84㎡ 매매", type: "매매", region: "남양주시 별내동", price: "8억 5,000만", status: "광고중", memo: "남향 · 즉시 입주 가능 · 도보 5분" },
      { name: "다산동 △△아파트 59㎡ 전세", type: "전세", region: "남양주시 다산동", price: "4억 2,000만", status: "접수", memo: "입주 2027년 2월 협의" },
      { name: "구리 수택동 ◇◇ 오피스텔 24평 월세", type: "월세", region: "구리시 수택동", price: "보증금 3,000 / 월 95", status: "계약완료", memo: "계약 완료 · 광고 내림 확인 필요" },
      { name: "별내동 ◇◇아파트 74㎡ 매매", type: "매매", region: "남양주시 별내동", price: "7억 2,000만", status: "계약완료", memo: "계약 완료 · 통보일 확인 중" },
      { name: "와부읍 ○○빌라 3층 59㎡ 매매", type: "매매", region: "남양주시 와부읍", price: "3억 1,000만", status: "계약완료", memo: "계약 완료 · 오늘 통보받음" },
      { name: "별내동 □□ 상가 1층", type: "상가·상업용", region: "남양주시 별내동", price: "보증금 5,000 / 월 220", status: "광고삭제완료", memo: "네이버·직방·당근·블로그 삭제 완료" }
    ].map(function (x) { x.id = uid(); x.createdAt = new Date().toISOString(); return x; });
    s.listings = L;
    s.d3 = [
      { id: uid(), listingId: L[2].id, name: L[2].name, notifiedAt: addDays(today, -1), platforms: { "네이버": true, "직방": false, "당근": true, "블로그": false } },
      { id: uid(), listingId: L[3].id, name: L[3].name, notifiedAt: addDays(today, -2), platforms: { "네이버": true, "직방": false, "당근": false, "블로그": false } },
      { id: uid(), listingId: L[4].id, name: L[4].name, notifiedAt: today, platforms: { "네이버": false, "직방": false, "당근": false, "블로그": false } },
      { id: uid(), listingId: null, name: "구리 인창동 ◇◇ 빌라 3층", notifiedAt: addDays(today, -4), platforms: { "네이버": true, "직방": true, "당근": false, "블로그": false } },
      { id: uid(), listingId: L[5].id, name: L[5].name, notifiedAt: addDays(today, -3), platforms: { "네이버": true, "직방": true, "당근": true, "블로그": true } }
    ].map(function (x) { x.createdAt = new Date().toISOString(); return x; });
    s.clients = [
      { name: "김○○", phone: "010-0000-0001", intent: "매수", budget: "8억 내외", nextContact: today, memo: "별내동 84㎡ 매매 · 주말 현장 희망" },
      { name: "이○○", phone: "010-0000-0002", intent: "월세", budget: "보증금 3,000 / 월 100 이내", nextContact: addDays(today, -1), memo: "다산동 월세 · 반려견 있음" },
      { name: "박○○", phone: "010-0000-0003", intent: "매도", budget: "시세 확인 요청", nextContact: addDays(today, 2), memo: "구리 수택동 아파트 · 실거래 정리 후 응대" },
      { name: "최○○", phone: "010-0000-0004", intent: "전세", budget: "4억 5,000 이내", nextContact: addDays(today, 4), memo: "별내·다산 전세 · 2월 입주" }
    ].map(function (x) { x.id = uid(); x.createdAt = new Date().toISOString(); return x; });
    s.ui.writer = {
      name: "별내동 ○○아파트 84㎡", type: "매매", region: "남양주시 별내동", price: "8억 5,000만",
      area: "전용 84㎡", floor: "12층 남향", points: "남향, 즉시 입주 가능, 도보 5분, 올수리", customer: "김○○",
      extra: "즉시 입주, 지하주차 1대, 시스템에어컨",
      contact: "공인중개사 한상우 · 010-2666-8249", platform: "네이버부동산 · 직방"
    };
    return s;
  }
  function hasAnyData() {
    return state.listings.length > 0 || state.clients.length > 0 || state.d3.length > 0;
  }
  function loadSample() {
    var start = function () {
      state = buildSampleState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      resetListingForm();
      resetClientForm();
      applyUiStateToInputs();
      renderAll();
      setTab("brief");
      save(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast("예시 데이터를 불러왔습니다. 탭을 눌러 둘러보세요.");
    };
    if (hasAnyData()) {
      askConfirm({
        title: "예시 데이터를 불러올까요?",
        text: "지금 입력된 매물·손님·D-3 데이터가 있으면 예시 데이터로 바뀝니다.\n필요하면 먼저 [데이터 백업(JSON)]을 받아 두세요.",
        okLabel: "불러오기"
      }).then(function (ok) { if (ok) start(); });
    } else {
      start();
    }
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function backupJson() {
    var payload = { app: "goodday-desk", version: 1, exportedAt: new Date().toISOString(), data: state };
    download("goodday-desk-backup-" + todayStr().replace(/-/g, "") + ".json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
    trackEvent("export_json", {});
    toast("백업 파일(JSON)을 내려받았습니다.", { link: false });
  }
  function restoreJson(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed;
      try { parsed = JSON.parse(String(reader.result)); } catch (e) { toast("JSON 파일을 읽지 못했습니다. 백업 파일을 확인해 주세요.", { link: false }); return; }
      var raw = parsed && parsed.data ? parsed.data : parsed;
      if (!raw || (!Array.isArray(raw.listings) && !Array.isArray(raw.clients) && !Array.isArray(raw.d3))) {
        toast("굿데이 중개노트 백업 파일 형식이 아닙니다.", { link: false });
        return;
      }
      var apply = function () {
        state = normalizeState(raw);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        resetListingForm();
        resetClientForm();
        applyUiStateToInputs();
        renderAll();
        trackEvent("restore_json", {});
        toast("백업 데이터를 복원했습니다.");
      };
      if (hasAnyData()) {
        askConfirm({
          title: "백업 데이터로 복원할까요?",
          text: "지금 브라우저에 있는 데이터가 백업 파일 내용으로 바뀝니다.\n이 작업은 되돌릴 수 없습니다.",
          okLabel: "복원"
        }).then(function (ok) { if (ok) apply(); });
      } else {
        apply();
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvRow(arr) { return arr.map(csvCell).join(","); }
  function buildCsv() {
    var today = todayStr();
    var lines = [];
    lines.push("굿데이 중개노트 내보내기," + fmtLongKo(today));
    lines.push("");
    lines.push("[매물 대장]");
    lines.push(csvRow(["매물명", "유형", "지역", "가격", "상태", "메모"]));
    state.listings.forEach(function (l) { lines.push(csvRow([l.name, l.type, l.region, l.price, l.status, l.memo])); });
    lines.push("");
    lines.push("[광고 D-3 관리]");
    lines.push(csvRow(["매물명", "통보일", "삭제 마감일", "상태", "남은 기간"].concat(PLATFORMS.map(function (p) { return p + " 삭제"; }))));
    sortedD3(today).forEach(function (x) {
      var st = x.info;
      lines.push(csvRow([x.item.name, x.item.notifiedAt, st.deadline, st.badge].concat(PLATFORMS.map(function (p) { return x.item.platforms[p] ? "완료" : "미완료"; }))));
    });
    lines.push("");
    lines.push("[손님 대장]");
    lines.push(csvRow(["이름", "연락처", "관심 유형", "예산/조건", "다음 연락일", "메모"]));
    state.clients.forEach(function (c) { lines.push(csvRow([c.name, c.phone, c.intent, c.budget, c.nextContact, c.memo])); });
    return "\uFEFF" + lines.join("\r\n") + "\r\n";
  }
  function exportCsv() {
    download("goodday-desk-" + todayStr().replace(/-/g, "") + ".csv", buildCsv(), "text/csv;charset=utf-8");
    trackEvent("export_csv", {});
    toast("CSV 파일을 내려받았습니다.", { link: false });
  }

  function shareHref(method) {
    var url = CONFIG.DESK_URL + SHARE_UTM;
    if (method === "threads") return "https://www.threads.net/intent/post?text=" + encodeURIComponent(SHARE_TEXT + "\n" + url);
    if (method === "x") return "https://twitter.com/intent/tweet?text=" + encodeURIComponent(SHARE_TEXT) + "&url=" + encodeURIComponent(url);
    return url;
  }
  function onShare(method) {
    trackEvent("share_desk", { method: method });
    if (method === "copy") {
      copyText(shareHref("copy")).then(function (ok) {
        toast(ok ? "공유 링크를 복사했습니다." : "복사가 막혔습니다. 주소창의 링크를 복사해 주세요.", { link: ok ? undefined : false, duration: 2600 });
      });
      return;
    }
    window.open(shareHref(method), "_blank", "noopener,noreferrer");
    toast(method === "threads" ? "스레드 공유 창을 열었습니다." : "X 공유 창을 열었습니다.", { link: false, duration: 2400 });
  }

  /* ------------------------------------------------------------------------
     14. 퍼널 / 전자책 슬롯 / 광고 슬롯
     ------------------------------------------------------------------------ */
  function renderPromo() {
    var el = $("promo-kit");
    if (!el) return;
    var c = PROMO_KIT_CONFIG;
    if (c.enabled) {
      el.className = "promo promo-on";
      el.innerHTML = '<div class="promo-copy">' +
          '<span class="promo-eyebrow">' + esc(c.badge || "출시") + "</span>" +
          "<strong>" + esc(c.title) + "</strong>" +
          "<p>" + esc(c.description) + "</p>" +
        "</div>" +
        '<a class="btn-primary" href="' + esc(c.url) + '" target="_blank" rel="noopener" data-track="click_promo_kit">' + esc(c.ctaLabel) + " ↗</a>";
    } else {
      el.className = "promo promo-off";
      el.innerHTML = '<div class="promo-copy">' +
          '<span class="promo-eyebrow">업데이트 소식</span>' +
          "<strong>실무 체크리스트·업데이트 안내</strong>" +
          "<p>" + esc(c.description) + "</p>" +
        "</div>" +
        '<a class="btn" href="' + esc(c.url) + '" target="_blank" rel="noopener" data-track="click_promo_kit">' + esc(c.ctaLabel) + " ↗</a>";
    }
  }

  function adDisclosure(cfg) {
    if (cfg.disclosureText) return cfg.disclosureText;
    if (cfg.mode === "affiliate") return "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";
    return "광고 · 대가를 제공받고 게재하는 홍보 콘텐츠입니다.";
  }
  function loadAdsense(client) {
    if (!window.__deskAdsenseLoaded) {
      window.__deskAdsenseLoaded = true;
      var s = document.createElement("script");
      s.async = true;
      s.crossOrigin = "anonymous";
      s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(client);
      document.head.appendChild(s);
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* noop */ }
  }
  function renderAdSlot() {
    var el = $("ad-slot");
    if (!el) return;
    var c = AD_SLOT_CONFIG || {};
    // 기본 OFF: 빈 박스가 전혀 보이지 않게 컨테이너 자체를 비우고 숨깁니다.
    if (!c.enabled) { el.innerHTML = ""; el.hidden = true; return; }
    var label = c.label || "광고";
    var disclosure = adDisclosure(c);
    var hasHref = !!(c.href && c.href.trim());
    var rel = "noopener noreferrer sponsored";

    // 1) AdSense
    if (c.mode === "adsense" && c.adsenseClient && c.adsenseSlot) {
      el.hidden = false;
      el.innerHTML = '<aside class="ad-adsense" aria-label="광고">' +
          '<span class="ad-label">' + esc(label) + "</span>" +
          '<ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(c.adsenseClient) + '" data-ad-slot="' + esc(c.adsenseSlot) + '" data-ad-format="auto" data-full-width-responsive="true"></ins>' +
          '<p class="ad-disclosure">' + esc(disclosure) + "</p>" +
        "</aside>";
      loadAdsense(c.adsenseClient);
      return;
    }

    // 2) 이미지 배너 (imageUrl 이 있으면 텍스트 배너 대신 반응형 이미지로)
    if (c.imageUrl && c.imageUrl.trim()) {
      var alt = c.imageAlt || c.headline || label;
      var imgInner = '<img src="' + esc(c.imageUrl.trim()) + '" alt="' + esc(alt) + '" loading="lazy">';
      var imgHtml = hasHref
        ? '<a class="ad-img-link" href="' + esc(c.href.trim()) + '" target="_blank" rel="' + rel + '">' + imgInner + "</a>"
        : imgInner;
      var head = '<div class="ad-head"><span class="ad-label">' + esc(label) + "</span>" +
        (hasHref && (c.headline || alt) ? '<a class="ad-title-link" href="' + esc(c.href.trim()) + '" target="_blank" rel="' + rel + '">' + esc(c.headline || alt) + " ↗</a>" : "") +
        "</div>";
      el.hidden = false;
      el.innerHTML = '<aside class="ad-slot"><div class="ad-card ad-image">' + head + imgHtml + '<p class="ad-disclosure">' + esc(disclosure) + "</p></div></aside>";
      return;
    }

    // 3) 텍스트 카드 (sponsor · affiliate)
    if (!c.headline && !c.subtext && !hasHref) { el.innerHTML = ""; el.hidden = true; return; }
    var cta = hasHref ? '<a class="btn-primary" href="' + esc(c.href.trim()) + '" target="_blank" rel="' + rel + '">' + esc(c.ctaText || "자세히 보기") + " ↗</a>" : "";
    el.hidden = false;
    el.innerHTML = '<aside class="ad-slot"><div class="ad-card">' +
        '<div class="ad-copy"><span class="ad-label">' + esc(label) + "</span>" +
          (c.headline ? "<h3>" + esc(c.headline) + "</h3>" : "") +
          (c.subtext ? "<p>" + esc(c.subtext) + "</p>" : "") +
        "</div>" + cta +
        '<p class="ad-disclosure">' + esc(disclosure) + "</p>" +
      "</div></aside>";
  }

  // Pro 유료 플랜 안내 슬롯 렌더 (PRO_PLAN_CONFIG.enabled === true 일 때만)
  function renderProPlan() {
    var el = $("pro-plan");
    if (!el) return;
    var c = PRO_PLAN_CONFIG || {};
    if (!c.enabled) { el.innerHTML = ""; el.hidden = true; return; }
    var feats = (c.features && c.features.length)
      ? '<ul class="pro-features">' + c.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>"
      : "";
    var link = (c.url && c.url.trim())
      ? '<a class="btn-primary" href="' + esc(c.url.trim()) + '" target="_blank" rel="noopener" data-track="click_pro_plan">' + esc(c.ctaLabel || "자세히 보기") + " ↗</a>"
      : "";
    el.hidden = false;
    el.innerHTML = '<aside class="card pad pro-card" aria-label="Pro 플랜 안내">' +
      '<div class="pro-copy"><span class="eyebrow">' + esc(c.badge || "Pro") + "</span>" +
        "<h3>" + esc(c.title || "Pro 플랜") + "</h3>" +
        (c.description ? "<p>" + esc(c.description) + "</p>" : "") + feats +
      "</div>" + link + "</aside>";
  }

  /* ------------------------------------------------------------------------
     15. 전체 렌더 / 이벤트 연결 / 초기화
     ------------------------------------------------------------------------ */
  function applyUiStateToInputs() {
    if (!state.ui.writer) state.ui.writer = defaultWriter();
    applyWriterForm(state.ui.writer);
    $("listing-search").value = state.ui.listingSearch || "";
    $("client-search").value = state.ui.clientSearch || "";
    if (!isValidYmd($("d3-notified").value)) $("d3-notified").value = todayStr();
  }
  function renderAll() {
    renderBrief();
    renderD3ListingSelect();
    renderD3List();
    renderListingFilters();
    renderListingList();
    renderClientFilters();
    renderClientList();
    renderWriterOut();
  }

  function bindEvents() {
    // 탭
    document.querySelectorAll('[role="tab"][data-tab]').forEach(function (btn) {
      btn.addEventListener("click", function () { setTab(btn.getAttribute("data-tab")); });
      btn.addEventListener("keydown", function (e) {
        var keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
        if (keys.indexOf(e.key) < 0) return;
        e.preventDefault();
        var list = Array.prototype.slice.call(document.querySelectorAll('[role="tab"][data-tab]'));
        var i = list.indexOf(btn);
        var next = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length;
        setTab(list[next].getAttribute("data-tab"), { focus: true });
      });
    });
    $("link-calc-tab").setAttribute("data-track", "click_calc");

    // 상단 도구
    //   모바일(≤600px)에서는 '데이터·공유' 버튼으로 백업/복원/CSV/공유 묶음을 펼친다. PC에서는 항상 1줄로 펼쳐져 있음.
    var dataToggle = $("data-toggle");
    var toolbarEl = document.querySelector(".toolbar");
    function setDataMenu(open) {
      if (!dataToggle || !toolbarEl) return;
      toolbarEl.classList.toggle("expanded", !!open);
      dataToggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if (dataToggle) {
      dataToggle.addEventListener("click", function () {
        setDataMenu(!toolbarEl.classList.contains("expanded"));
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toolbarEl && toolbarEl.classList.contains("expanded")) setDataMenu(false);
    });
    $("btn-sample").addEventListener("click", loadSample);
    $("btn-backup").addEventListener("click", function () { backupJson(); setDataMenu(false); });
    $("btn-csv").addEventListener("click", function () { exportCsv(); setDataMenu(false); });
    $("file-restore").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      restoreJson(f);
      e.target.value = "";
    });
    document.querySelectorAll("[data-share]").forEach(function (btn) {
      btn.addEventListener("click", function () { onShare(btn.getAttribute("data-share")); setDataMenu(false); });
    });

    // 브리핑
    $("brief-new-d3").addEventListener("click", function () {
      setTab("d3");
      if (!isValidYmd($("d3-notified").value)) $("d3-notified").value = todayStr();
      $("d3-name").focus();
    });
    document.getElementById("panel-brief").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      var id = btn.getAttribute("data-id");
      if (act === "goto-d3") {
        setTab("d3");
        if (id) {
          var card = document.querySelector('.d3-item[data-id="' + id + '"]');
          if (card) card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      } else if (act === "goto-ledger") {
        setTab("ledger");
      } else if (act === "start-d3") {
        startD3FromListing(id);
      }
    });

    // D-3
    $("d3-form").addEventListener("submit", submitD3);
    $("d3-listing").addEventListener("change", function () {
      var id = $("d3-listing").value;
      if (!id) return;
      var l = state.listings.find(function (x) { return x.id === id; });
      if (l) $("d3-name").value = l.name;
    });
    $("d3-list").addEventListener("change", onD3ListChange);
    $("d3-list").addEventListener("click", onD3ListClick);

    // 매물
    $("listing-form").addEventListener("submit", submitListing);
    $("listing-cancel").addEventListener("click", resetListingForm);
    $("listing-search").addEventListener("input", function () {
      state.ui.listingSearch = $("listing-search").value;
      renderListingList();
    });
    $("listing-filters").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-filter]") : null;
      if (!btn) return;
      state.ui.listingFilter = btn.getAttribute("data-filter");
      renderListingFilters();
      renderListingList();
    });
    $("listing-list").addEventListener("change", function (e) {
      var sel = e.target.closest ? e.target.closest('[data-act="listing-status"]') : null;
      if (!sel) return;
      var id = sel.closest(".item").getAttribute("data-id");
      var l = state.listings.find(function (x) { return x.id === id; });
      if (!l) return;
      l.status = sel.value;
      save();
      renderAll();
      toast("매물 상태를 '" + l.status + "'로 바꿨습니다.");
    });
    $("listing-list").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!btn) return;
      var id = btn.closest(".item").getAttribute("data-id");
      var act = btn.getAttribute("data-act");
      if (act === "listing-edit") startEditListing(id);
      else if (act === "listing-to-d3") startD3FromListing(id);
      else if (act === "listing-del") {
        var l = state.listings.find(function (x) { return x.id === id; });
        if (!l) return;
        askConfirm({
          title: "매물을 삭제할까요?",
          text: "'" + l.name + "' 매물을 대장에서 삭제합니다.\n연결된 광고 D-3 일정은 그대로 남습니다.",
          okLabel: "삭제",
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          state.listings = state.listings.filter(function (x) { return x.id !== id; });
          if (editingListingId === id) resetListingForm();
          save(); renderAll();
          toast("매물을 삭제했습니다.");
        });
      }
    });

    // 손님
    $("client-form").addEventListener("submit", submitClient);
    $("client-cancel").addEventListener("click", resetClientForm);
    $("client-search").addEventListener("input", function () {
      state.ui.clientSearch = $("client-search").value;
      renderClientList();
    });
    $("client-filters").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-filter]") : null;
      if (!btn) return;
      state.ui.clientFilter = btn.getAttribute("data-filter");
      renderClientFilters();
      renderClientList();
    });
    $("client-list").addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-act]") : null;
      if (!btn) return;
      var id = btn.closest(".item").getAttribute("data-id");
      var act = btn.getAttribute("data-act");
      if (act === "client-edit") startEditClient(id);
      else if (act === "client-del") {
        var c = state.clients.find(function (x) { return x.id === id; });
        if (!c) return;
        askConfirm({
          title: "손님을 삭제할까요?",
          text: "'" + c.name + "' 손님을 대장에서 삭제합니다.",
          okLabel: "삭제",
          danger: true
        }).then(function (ok) {
          if (!ok) return;
          state.clients = state.clients.filter(function (x) { return x.id !== id; });
          if (editingClientId === id) resetClientForm();
          save(); renderAll();
          toast("손님을 삭제했습니다.");
        });
      }
    });

    // 문구 생성기
    $("writer-form").addEventListener("input", onWriterInput);
    // 입력 중 다시 그리기 직후 포커스를 옮기면 blur→change가 한 번 더 올라오는데,
    // 값이 그대로면 다시 렌더하지 않는다(바로 누른 복사 버튼이 교체되어 클릭을 놓치는 것 방지)
    $("writer-form").addEventListener("change", function () {
      var w = readWriterForm();
      var cur = state.ui.writer || {};
      var same = Object.keys(w).every(function (k) { return String(w[k]) === String(cur[k] == null ? "" : cur[k]); });
      if (same) return;
      onWriterInput();
    });
    $("writer-form").addEventListener("submit", function (e) { e.preventDefault(); });
    $("writer-clear").addEventListener("click", clearWriter);
    $("writer-copy").addEventListener("click", onWriterCopy);
    $("cp-out").addEventListener("click", onCpOutClick);
    $("paste-ledger-apply").addEventListener("click", applyPasteToLedger);
    $("paste-writer-apply").addEventListener("click", applyPasteToWriter);
    $("writer-footer").addEventListener("change", function () {
      state.ui.writerFooter = $("writer-footer").checked;
      save();
      renderWriterOut();
    });
    document.querySelectorAll(".out-tab").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.ui.writerTab = btn.getAttribute("data-out");
        save();
        renderWriterOut();
      });
      btn.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        var list = Array.prototype.slice.call(document.querySelectorAll(".out-tab"));
        var i = list.indexOf(btn);
        var next = list[(i + (e.key === "ArrowRight" ? 1 : -1) + list.length) % list.length];
        state.ui.writerTab = next.getAttribute("data-out");
        save();
        renderWriterOut();
        next.focus();
      });
    });

    // 모달
    $("modal-ok").addEventListener("click", function () { closeModal(true); });
    $("modal-cancel").addEventListener("click", function () { closeModal(false); });
    $("modal").addEventListener("click", function (e) { if (e.target === $("modal")) closeModal(false); });
    document.addEventListener("keydown", function (e) {
      if ($("modal").hidden) return;
      if (e.key === "Escape") { e.preventDefault(); closeModal(false); }
      else if (e.key === "Tab") {
        // 간단한 포커스 트랩 (취소 ↔ 확인)
        e.preventDefault();
        var next = document.activeElement === $("modal-ok") ? $("modal-cancel") : $("modal-ok");
        next.focus();
      }
    });
  }

  function init() {
    initTheme();
    state = loadState();
    bindEvents();
    initAnalytics();
    renderPromo();
    renderAdSlot();
    renderProPlan();
    applyUiStateToInputs();
    var hash = (location.hash || "").replace("#", "");
    setTab(["brief", "d3", "ledger", "writer"].indexOf(hash) >= 0 ? hash : "brief", { updateHash: false });
    if (!hasAnyData() && !$("save-state").textContent) $("save-state").textContent = "저장된 데이터 없음";
    renderAll();
    document.documentElement.setAttribute("data-ready", "1");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
