/**
 * Logic cho trang thiệp mời khách (index.html)
 */
(function () {
  "use strict";

  const config = window.GRADUATION_CONFIG || {};

  // >>> LINK GOOGLE APPS SCRIPT WEB APP (ĐỒNG BỘ GOOGLE SHEETS RSVP) <<<
  const RSVP_ENDPOINT =
    config.rsvpEndpoint ||
    "https://script.google.com/macros/s/AKfycbwtC3BNYKVK8h88GkNdQBclOTg9jBuP-Ftc3HhnYuoA75f27Bs2Xal68i_9j3oFrSss/exec";

  // >>> DÁN LINK ALBUM GOOGLE PHOTOS / GOOGLE DRIVE SAU BUỔI LỄ <<<
  const PHOTO_ALBUM_URL = "";
  const ALBUM_HIGHLIGHT_IMAGES = [
    "highlight-1.jpg",
    "highlight-2.jpg",
    "highlight-3.jpg",
    "highlight-4.jpg",
  ];

  const RSVP_STORAGE_KEY = "uth_grad_rsvp_v1";
  const WISHES_STORAGE_KEY = "uth_grad_wishes_v1";
  const INVITE_HISTORY_STORAGE_KEY = "uth_grad_invite_history_v1";
  const INVITED_SEEN_STORAGE_KEY = "uth_grad_invited_seen_v1";
  const DECLINE_STATUS = "Tiếc quá, mình bận";
  const DEFAULT_MUSIC_VOLUME = 0.45;

  const els = {
    bgMusic: document.getElementById("bg-music"),
    musicToggleBtn: document.getElementById("music-toggle-btn"),
    envelopeOverlay: document.getElementById("envelope-overlay"),
    innerCardBtn: document.getElementById("inner-card-btn"),
    waxSealBtn: document.getElementById("wax-seal-btn"),
    coverSchoolShort: document.getElementById("cover-school-short"),
    coverClassLabel: document.getElementById("cover-class-label"),
    waxSealMonogram: document.getElementById("wax-seal-monogram"),
    coverSalutation: document.getElementById("cover-salutation"),
    coverGuestName: document.getElementById("cover-guest-name"),
    cardGreetingGuest: document.getElementById("card-greeting-guest"),
    mainCard: document.getElementById("main-card"),
    photoFrame: document.getElementById("photo-frame"),
    graduatePhoto: document.getElementById("graduate-photo"),
    graduateName: document.getElementById("graduate-name"),
    graduateMajor: document.getElementById("graduate-major"),
    graduateSchool: document.getElementById("graduate-school"),
    invitationMessage: document.getElementById("invitation-message"),
    eventDatetime: document.getElementById("event-datetime"),
    eventLocation: document.getElementById("event-location"),
    eventCountdown: document.getElementById("event-countdown"),
    btnCopyAddress: document.getElementById("btn-copy-address"),
    copyAddressLabel: document.getElementById("copy-address-label"),
    btnCopyMapsUrl: document.getElementById("btn-copy-maps-url"),
    copyMapsLabel: document.getElementById("copy-maps-label"),
    scheduleBlock: document.getElementById("schedule-block"),
    scheduleList: document.getElementById("schedule-list"),
    guestNote: document.getElementById("guest-note"),
    btnGoogleMaps: document.getElementById("btn-google-maps"),
    btnGoogleCalendar: document.getElementById("btn-google-calendar"),
    btnCallHost: document.getElementById("btn-call-host"),
    btnReplayCover: document.getElementById("btn-replay-cover"),
    rsvpForm: document.getElementById("rsvp-form"),
    rsvpNameField: document.getElementById("rsvp-name-field"),
    rsvpName: document.getElementById("rsvp-name"),
    rsvpNameError: document.getElementById("rsvp-name-error"),
    rsvpGuestNameDisplay: document.getElementById("rsvp-guest-name-display"),
    rsvpQuestionSuffix: document.getElementById("rsvp-question-suffix"),
    rsvpWish: document.getElementById("rsvp-wish"),
    rsvpSubmitError: document.getElementById("rsvp-submit-error"),
    rsvpSubmitBtn: document.getElementById("rsvp-submit-btn"),
    rsvpConfirmedBox: document.getElementById("rsvp-confirmed-box"),
    rsvpThankText: document.getElementById("rsvp-thank-text"),
    rsvpSummaryList: document.getElementById("rsvp-summary-list"),
    rsvpEditBtn: document.getElementById("rsvp-edit-btn"),
    wishMarquee: document.getElementById("wish-marquee"),
    wishMarqueeLanes: document.getElementById("wish-marquee-lanes"),
    albumEmptyState: document.getElementById("album-empty-state"),
    albumReadyState: document.getElementById("album-ready-state"),
    albumPreviewGrid: document.getElementById("album-preview-grid"),
    btnOpenAlbum: document.getElementById("btn-open-album"),
    photoLightbox: document.getElementById("photo-lightbox"),
    lightboxClose: document.getElementById("lightbox-close"),
    lightboxPrev: document.getElementById("lightbox-prev"),
    lightboxNext: document.getElementById("lightbox-next"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxFallback: document.getElementById("lightbox-fallback"),
    lightboxFallbackText: document.getElementById("lightbox-fallback-text"),
    lightboxCaption: document.getElementById("lightbox-caption"),
  };

  let hasOpened = false;
  let openTransitionFadeTimer = null;
  let openTransitionFinishTimer = null;
  const copyResetTimers = new WeakMap();
  let musicManuallyMuted = false;
  let musicUnlockBound = false;
  let shimmerRafId = null;
  let shimmerCanvasEl = null;
  let ambientGlitterLayerEl = null;
  let ambientGlitterInitialTimer = null;
  let ambientGlitterInterval = null;
  const AMBIENT_GLITTER_INTERVAL_MS = 5000;
  let photoGlintTimer = null;
  const PHOTO_GLINT_INTERVAL_MS = 30000;
  const MUSIC_UNLOCK_EVENTS = ["pointerdown", "touchstart", "click", "keydown"];
  let autoScrollRafId = null;
  let autoScrollStartTimer = null;
  let autoScrollResumeTimer = null;
  let autoScrollActive = false;
  let autoScrollListenersBound = false;
  const AUTO_SCROLL_PX_PER_SEC = 20;
  const AUTO_SCROLL_RESUME_DELAY_MS = 15000;
  const AUTO_SCROLL_STOP_EVENTS = [
    "pointerdown",
    "touchstart",
    "touchmove",
    "wheel",
    "keydown",
    "click",
  ];
  const marqueePool = new Map();
  let marqueeQueueIds = [];
  let marqueeLaneEls = [];
  let marqueeLaneFreeAt = [];
  let marqueeLaneBag = [];
  let marqueeSchedulerTimer = null;
  let marqueeCursor = 0;
  let marqueeLastLane = -1;
  let marqueeNextGlobalLaunchAt = 0;
  let lightboxIndex = 0;
  let lastTriggerEl = null;

  let currentGuestContext = {
    xung: config.defaultSalutation || "Thân mời",
    ten: config.defaultGuestName || "Bạn",
    rawTen: "",
    storageKey: "__default__",
  };

  /**
   * Chuẩn hóa chuỗi đọc từ URLSearchParams
   */
  function cleanParam(rawValue, fallback) {
    if (typeof rawValue !== "string") return fallback;
    const trimmed = rawValue.replace(/\s+/g, " ").trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }

  /**
   * Sao chép an toàn trên cả iOS Safari, Zalo Webview & Messenger
   */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_err) {
        // Fallback bên dưới
      }
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  /**
   * Định dạng ISO datetime sang chuẩn YYYYMMDDTHHMMSS cho Google Calendar
   */
  function toGoogleCalendarStamp(isoString) {
    const match = String(isoString || "").match(
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/
    );
    if (match) {
      return `${match[1]}${match[2]}${match[3]}T${match[4]}${match[5]}${match[6]}`;
    }
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${parsed.getFullYear()}${pad(parsed.getMonth() + 1)}${pad(parsed.getDate())}` +
      `T${pad(parsed.getHours())}${pad(parsed.getMinutes())}${pad(parsed.getSeconds())}`
    );
  }

  /**
   * Đổ thông tin khách mời từ URL (?xung=...&ten=...)
   */
  function applyGuestPersonalization() {
    const params = new URLSearchParams(window.location.search);
    const defaultSalutation = config.defaultSalutation || "Thân mời";
    const defaultGuestName = config.defaultGuestName || "Bạn";

    const xung = cleanParam(params.get("xung"), defaultSalutation);
    const rawTen = cleanParam(params.get("ten"), "");
    const ten = rawTen || defaultGuestName;

    currentGuestContext = {
      xung,
      ten,
      rawTen,
      storageKey: rawTen
        ? `${xung.toLowerCase()}::${rawTen.toLowerCase()}`
        : "__default__",
    };

    if (els.coverSalutation) els.coverSalutation.textContent = xung;
    if (els.coverGuestName) els.coverGuestName.textContent = ten;
    if (els.cardGreetingGuest) {
      els.cardGreetingGuest.textContent = `${xung}: ${ten}`;
    }
    if (els.rsvpName && rawTen) {
      els.rsvpName.value = rawTen;
    }
    if (els.rsvpNameField) {
      els.rsvpNameField.hidden = Boolean(rawTen);
    }
    syncRsvpQuestionHeading(rawTen);

    const ownerName = config.ownerName || "Phan Thế Phong";
    document.title = `${xung} ${ten} — Lễ Tốt Nghiệp | ${ownerName} (UTH)`;
  }

  /**
   * Hiển thị lịch trình dự kiến từ config.js
   */
  function renderSchedule() {
    if (!els.scheduleBlock || !els.scheduleList) return;
    const items = Array.isArray(config.schedule) ? config.schedule : [];
    if (items.length === 0) {
      els.scheduleBlock.hidden = true;
      return;
    }

    els.scheduleBlock.hidden = false;
    els.scheduleList.textContent = "";
    const fragment = document.createDocumentFragment();

    items.forEach((item) => {
      if (!item || (!item.time && !item.text)) return;
      const li = document.createElement("li");
      li.className = "schedule-item";

      const timeSpan = document.createElement("span");
      timeSpan.className = "schedule-time";
      timeSpan.textContent = item.time || "";

      const textSpan = document.createElement("span");
      textSpan.textContent = item.text || "";

      li.appendChild(timeSpan);
      li.appendChild(textSpan);
      fragment.appendChild(li);
    });

    els.scheduleList.appendChild(fragment);
  }

  /**
   * Đồng bộ cấu hình từ config.js vào giao diện và nút tiện ích
   */
  function applyEventConfig() {
    if (els.coverSchoolShort && config.schoolShort) {
      els.coverSchoolShort.textContent = config.schoolShort;
    }
    if (els.coverClassLabel && config.classLabel) {
      els.coverClassLabel.textContent = config.classLabel;
    }
    if (els.waxSealMonogram && config.monogram) {
      els.waxSealMonogram.textContent = config.monogram;
    }
    if (els.graduateName && config.ownerName) {
      els.graduateName.textContent = config.ownerName;
    }
    if (els.graduateMajor && config.major) {
      els.graduateMajor.textContent = config.major;
    }
    if (els.graduateSchool && config.school) {
      els.graduateSchool.textContent = config.school;
    }
    if (els.invitationMessage && config.invitationMessage) {
      els.invitationMessage.textContent = config.invitationMessage;
    }
    if (els.eventDatetime && config.dateTimeDisplay) {
      els.eventDatetime.textContent = config.dateTimeDisplay;
    }
    if (els.eventLocation && config.locationDisplay) {
      els.eventLocation.textContent = config.locationDisplay;
    }

    if (els.guestNote) {
      const note = (config.guestNote || "").trim();
      if (note) {
        els.guestNote.textContent = note;
        els.guestNote.hidden = false;
      } else {
        els.guestNote.hidden = true;
      }
    }

    if (els.btnCallHost) {
      const phone = (config.contactPhone || "").trim();
      if (phone) {
        els.btnCallHost.href = `tel:${phone.replace(/\s+/g, "")}`;
        els.btnCallHost.textContent = `Liên hệ nhanh khi tới cổng: ${phone}`;
        els.btnCallHost.hidden = false;
      } else {
        els.btnCallHost.hidden = true;
      }
    }

    if (els.btnGoogleMaps) {
      els.btnGoogleMaps.href = getMapsUrl();
    }

    if (els.btnGoogleCalendar) {
      const startStamp = toGoogleCalendarStamp(config.calendarStartISO);
      const endStamp = toGoogleCalendarStamp(config.calendarEndISO);
      const calParams = new URLSearchParams({
        action: "TEMPLATE",
        text:
          config.calendarTitle ||
          `Lễ Tốt Nghiệp — ${config.ownerName || "Phan Thế Phong"} (UTH)`,
        details: config.calendarDetails || "",
        location: config.locationDisplay || "",
      });
      if (startStamp && endStamp) {
        calParams.set("dates", `${startStamp}/${endStamp}`);
      }
      if (config.timeZone) {
        calParams.set("ctz", config.timeZone);
      }
      els.btnGoogleCalendar.href =
        "https://calendar.google.com/calendar/render?" + calParams.toString();
    }

    renderSchedule();
    renderCountdown();
  }

  /**
   * Hiển thị số ngày đếm ngược tới lễ tốt nghiệp (tự ẩn nếu đã qua hoặc tắt)
   */
  function renderCountdown() {
    if (!els.eventCountdown) return;
    if (!config.showCountdown || !config.calendarStartISO) {
      els.eventCountdown.hidden = true;
      return;
    }

    const eventDate = new Date(config.calendarStartISO);
    if (Number.isNaN(eventDate.getTime())) {
      els.eventCountdown.hidden = true;
      return;
    }

    const now = new Date();
    const diffMs = eventDate.getTime() - now.getTime();
    if (diffMs <= 0) {
      els.eventCountdown.hidden = true;
      return;
    }

    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    els.eventCountdown.textContent =
      diffDays === 1
        ? "Chỉ còn 1 ngày nữa tới buổi lễ"
        : `Còn ${diffDays} ngày nữa tới buổi lễ`;
    els.eventCountdown.hidden = false;
  }

  /**
   * Xử lý ảnh avatar.jpg với fallback SVG mượt mà khi chưa có ảnh
   */
  function setupAvatarImage() {
    const img = els.graduatePhoto;
    const frame = els.photoFrame;
    if (!img || !frame) return;

    const showLoadedPhoto = () => {
      if (img.naturalWidth > 0) {
        frame.classList.add("has-photo");
      }
    };

    const showSvgFallback = () => {
      frame.classList.remove("has-photo");
    };

    img.addEventListener("load", showLoadedPhoto);
    img.addEventListener("error", showSvgFallback);

    if (img.complete) {
      if (img.naturalWidth > 0) {
        showLoadedPhoto();
      } else {
        showSvgFallback();
      }
    }
  }

  /* ========================================================================
     1. NHẠC NỀN (music.mp3) & NÚT ĐĨA NHẠC XOAY
     ======================================================================== */

  function syncMusicButtonState(isPlaying) {
    if (!els.musicToggleBtn) return;
    els.musicToggleBtn.classList.toggle("is-playing", isPlaying);
    els.musicToggleBtn.setAttribute("aria-pressed", String(isPlaying));
  }

  function detachMusicAutoplayUnlock() {
    if (!musicUnlockBound) return;
    musicUnlockBound = false;
    MUSIC_UNLOCK_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, handleFirstGestureMusicUnlock, true);
    });
  }

  function handleFirstGestureMusicUnlock(event) {
    if (musicManuallyMuted) {
      detachMusicAutoplayUnlock();
      return;
    }
    if (
      els.musicToggleBtn &&
      event &&
      event.target &&
      (event.target === els.musicToggleBtn ||
        (typeof els.musicToggleBtn.contains === "function" &&
          els.musicToggleBtn.contains(event.target)))
    ) {
      return;
    }
    startBackgroundMusic();
  }

  function attachMusicAutoplayUnlock() {
    if (musicUnlockBound || musicManuallyMuted) return;
    musicUnlockBound = true;
    MUSIC_UNLOCK_EVENTS.forEach((evt) => {
      window.addEventListener(evt, handleFirstGestureMusicUnlock, {
        capture: true,
        passive: true,
      });
    });
  }

  function startBackgroundMusic() {
    const audio = els.bgMusic;
    if (!audio || musicManuallyMuted || typeof audio.play !== "function") return;
    audio.volume = DEFAULT_MUSIC_VOLUME;

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            syncMusicButtonState(true);
            detachMusicAutoplayUnlock();
          })
          .catch(() => {
            syncMusicButtonState(false);
            attachMusicAutoplayUnlock();
          });
      } else {
        const playing = !audio.paused;
        syncMusicButtonState(playing);
        if (playing) {
          detachMusicAutoplayUnlock();
        } else {
          attachMusicAutoplayUnlock();
        }
      }
    } catch (_err) {
      syncMusicButtonState(false);
      attachMusicAutoplayUnlock();
    }
  }

  function setupBackgroundMusic() {
    const audio = els.bgMusic;
    const btn = els.musicToggleBtn;
    if (!audio || !btn) return;

    audio.volume = DEFAULT_MUSIC_VOLUME;

    audio.addEventListener("play", () => {
      syncMusicButtonState(true);
      detachMusicAutoplayUnlock();
    });
    audio.addEventListener("pause", () => syncMusicButtonState(false));
    audio.addEventListener("error", () => {
      syncMusicButtonState(false);
      detachMusicAutoplayUnlock();
    });

    btn.addEventListener("click", () => {
      if (!audio.paused) {
        musicManuallyMuted = true;
        detachMusicAutoplayUnlock();
        audio.pause();
        return;
      }
      musicManuallyMuted = false;
      startBackgroundMusic();
    });

    // Tự phát nhạc ngay khi vừa vào trang; gắn sẵn bộ mở khóa ở thao tác đầu tiên
    // phòng trường hợp trình duyệt chặn autoplay khi chưa có tương tác
    if (typeof audio.play === "function") {
      attachMusicAutoplayUnlock();
      startBackgroundMusic();
    }
  }

  function spawnAmbientGlitterPinch() {
    if (document.hidden || !document.body) return;
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    if (!ambientGlitterLayerEl) {
      ambientGlitterLayerEl = document.createElement("div");
      ambientGlitterLayerEl.className = "ambient-glitter-layer";
      ambientGlitterLayerEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(ambientGlitterLayerEl);
    }

    // Tông vàng kim ấm nổi rõ dịu mắt trên cả nền xanh phong bì lẫn nền giấy kem thiệp mời
    const palette = ["#D4AF37", "#E6BE53", "#C59624", "#F0D78C"];
    const flakeCount = 8;

    for (let i = 0; i < flakeCount; i += 1) {
      const flake = document.createElement("span");
      const isDiamond = i % 2 === 1;
      flake.className = isDiamond
        ? "ambient-glitter-flake is-diamond"
        : "ambient-glitter-flake";

      const leftPct = 8 + Math.random() * 84;
      const sizePx = (2.6 + Math.random() * 2.4).toFixed(1);
      const durationSec = (3.6 + Math.random() * 1.4).toFixed(2);
      const delaySec = (Math.random() * 0.7).toFixed(2);
      const driftMid = `${Math.round(Math.random() * 34 - 17)}px`;
      const driftEnd = `${Math.round(Math.random() * 44 - 22)}px`;
      const opacityVal = (0.55 + Math.random() * 0.28).toFixed(2);

      flake.style.setProperty("--glitter-left", `${leftPct.toFixed(1)}%`);
      flake.style.setProperty("--glitter-size", `${sizePx}px`);
      flake.style.setProperty("--glitter-duration", `${durationSec}s`);
      flake.style.setProperty("--glitter-delay", `${delaySec}s`);
      flake.style.setProperty("--glitter-drift-mid", driftMid);
      flake.style.setProperty("--glitter-drift-end", driftEnd);
      flake.style.setProperty("--glitter-opacity", opacityVal);
      flake.style.setProperty(
        "--glitter-color",
        palette[i % palette.length]
      );

      ambientGlitterLayerEl.appendChild(flake);
      const lifeMs = Math.round(
        (Number(durationSec) + Number(delaySec)) * 1000 + 250
      );
      window.setTimeout(() => {
        if (flake.parentNode) flake.parentNode.removeChild(flake);
      }, lifeMs);
    }
  }

  function startAmbientGlitterLoop() {
    if (ambientGlitterInterval !== null) return;
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    ambientGlitterInitialTimer = window.setTimeout(() => {
      ambientGlitterInitialTimer = null;
      spawnAmbientGlitterPinch();
    }, 900);

    ambientGlitterInterval = window.setInterval(() => {
      spawnAmbientGlitterPinch();
    }, AMBIENT_GLITTER_INTERVAL_MS);
  }

  function stopGoldenShimmer() {
    if (shimmerRafId !== null) {
      window.cancelAnimationFrame(shimmerRafId);
      shimmerRafId = null;
    }
    if (shimmerCanvasEl && shimmerCanvasEl.parentNode) {
      shimmerCanvasEl.parentNode.removeChild(shimmerCanvasEl);
    }
    shimmerCanvasEl = null;
  }

  /**
   * Hiệu ứng nhũ vàng kim & hạt sáng lơ lửng nhẹ nhàng khi mở thiệp
   * (thay thế pháo bông bắn nổ)
   */
  function launchGoldenShimmer() {
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    stopGoldenShimmer();

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "60";

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth || document.documentElement.clientWidth || 390;
    const height = window.innerHeight || document.documentElement.clientHeight || 844;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    document.body.appendChild(canvas);
    shimmerCanvasEl = canvas;

    const palette = [
      "rgba(212, 175, 55,",
      "rgba(243, 229, 171,",
      "rgba(198, 151, 40,",
      "rgba(0, 64, 128,",
    ];

    const count = width < 640 ? 34 : 48;
    const particles = [];
    for (let i = 0; i < count; i += 1) {
      const isOrb = i % 3 === 0;
      particles.push({
        x: Math.random() * width,
        y: height * (0.02 + Math.random() * 0.6),
        vx: (Math.random() - 0.5) * 20,
        vy: isOrb ? 22 + Math.random() * 28 : 34 + Math.random() * 40,
        size: isOrb ? 2.5 + Math.random() * 3.5 : 4.5 + Math.random() * 4.5,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: (Math.random() - 0.5) * 2.8,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 12 + Math.random() * 20,
        alpha: isOrb ? 0.52 + Math.random() * 0.28 : 0.72 + Math.random() * 0.24,
        color: isOrb && i % 6 === 0 ? palette[3] : palette[i % 3],
        isOrb,
      });
    }

    const durationMs = 2900;
    const fadeInMs = 360;
    const fadeStartMs = 1900;
    const startTime = performance.now();
    let prevTime = startTime;

    function frame(now) {
      const elapsed = now - startTime;
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      if (elapsed >= durationMs) {
        stopGoldenShimmer();
        return;
      }

      const fadeIn = elapsed < fadeInMs ? elapsed / fadeInMs : 1;
      const fadeOut =
        elapsed > fadeStartMs
          ? Math.max(0, 1 - (elapsed - fadeStartMs) / (durationMs - fadeStartMs))
          : 1;
      const globalFade = Math.min(fadeIn, fadeOut);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.swayPhase += dt * 2.1;
        p.tilt += p.tiltSpeed * dt;
        p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.vy * dt;

        const localAlpha = p.alpha * globalFade;
        if (localAlpha <= 0.01) continue;

        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.isOrb) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color} ${localAlpha.toFixed(3)})`;
          ctx.fill();
        } else {
          ctx.rotate(p.tilt);
          ctx.scale(Math.cos(p.tilt * 1.4), 1);
          ctx.fillStyle = `${p.color} ${localAlpha.toFixed(3)})`;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.32, p.size, p.size * 0.64);
        }
        ctx.restore();
      }

      shimmerRafId = window.requestAnimationFrame(frame);
    }

    shimmerRafId = window.requestAnimationFrame(frame);
  }

  function triggerPhotoFrameGlint() {
    const frame = els.photoFrame;
    if (!frame) return;
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    frame.classList.remove("is-glinting");
    void frame.offsetWidth;
    frame.classList.add("is-glinting");
  }

  function stopPhotoGlintLoop() {
    if (photoGlintTimer !== null) {
      window.clearInterval(photoGlintTimer);
      photoGlintTimer = null;
    }
    if (els.photoFrame) {
      els.photoFrame.classList.remove("is-glinting");
    }
  }

  function startPhotoGlintLoop() {
    stopPhotoGlintLoop();
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    triggerPhotoFrameGlint();
    photoGlintTimer = window.setInterval(() => {
      if (!hasOpened || document.hidden) return;
      triggerPhotoFrameGlint();
    }, PHOTO_GLINT_INTERVAL_MS);
  }

  function triggerOpeningHeroEffect() {
    const hero = document.querySelector(".story-hero");
    if (hero) {
      hero.classList.remove("is-opening-reveal");
      // Force reflow để có thể phát lại hiệu ứng khi xem lại phong bì
      void hero.offsetWidth;
      hero.classList.add("is-opening-reveal");
    }
    startPhotoGlintLoop();
    launchGoldenShimmer();
  }

  function isUserTypingInTextField() {
    const active = document.activeElement;
    if (!active || !active.tagName) return false;
    const tag = String(active.tagName).toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      const type = String(active.type || "text").toLowerCase();
      return (
        type === "text" ||
        type === "search" ||
        type === "email" ||
        type === "tel" ||
        type === "url" ||
        type === "number" ||
        type === "password"
      );
    }
    return false;
  }

  function detachAutoScrollStopListeners() {
    if (!autoScrollListenersBound) return;
    autoScrollListenersBound = false;
    AUTO_SCROLL_STOP_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, handleAutoScrollUserInterrupt, true);
    });
  }

  function pauseGentleAutoScroll() {
    autoScrollActive = false;
    document.documentElement.style.scrollBehavior = "";
    window.clearTimeout(autoScrollStartTimer);
    autoScrollStartTimer = null;
    if (autoScrollRafId !== null) {
      window.cancelAnimationFrame(autoScrollRafId);
      autoScrollRafId = null;
    }
  }

  function stopGentleAutoScroll() {
    pauseGentleAutoScroll();
    window.clearTimeout(autoScrollResumeTimer);
    autoScrollResumeTimer = null;
    detachAutoScrollStopListeners();
  }

  function startGentleAutoScrollLoop() {
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !hasOpened || document.hidden) return;

    const maxAtStart = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const startY = window.scrollY || 0;
    if (maxAtStart - startY <= 4) {
      pauseGentleAutoScroll();
      return;
    }

    autoScrollActive = true;
    document.documentElement.style.scrollBehavior = "auto";
    let autoScrollPos = startY;
    let lastTime = window.performance.now();
    const rampStart = lastTime;

    function step(now) {
      if (!autoScrollActive || !hasOpened) return;
      if (document.hidden) {
        pauseGentleAutoScroll();
        scheduleAutoScrollResume();
        return;
      }

      // Dừng ngay nếu người dùng kéo thanh cuộn thủ công và hẹn bật lại sau 15s
      if (Math.abs((window.scrollY || 0) - autoScrollPos) > 16) {
        handleAutoScrollUserInterrupt();
        return;
      }

      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const ramp = Math.min(1, (now - rampStart) / 1600);
      const ease = ramp * ramp * (3 - 2 * ramp);
      autoScrollPos += AUTO_SCROLL_PX_PER_SEC * ease * dt;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (autoScrollPos >= maxScroll) {
        window.scrollTo(0, maxScroll);
        pauseGentleAutoScroll();
        return;
      }

      window.scrollTo(0, autoScrollPos);
      autoScrollRafId = window.requestAnimationFrame(step);
    }

    autoScrollRafId = window.requestAnimationFrame(step);
  }

  function scheduleAutoScrollResume() {
    window.clearTimeout(autoScrollResumeTimer);
    autoScrollResumeTimer = null;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !hasOpened) return;

    autoScrollResumeTimer = window.setTimeout(() => {
      autoScrollResumeTimer = null;
      if (!hasOpened) return;

      const lightboxOpen = Boolean(
        els.photoLightbox && !els.photoLightbox.hidden
      );
      if (document.hidden || lightboxOpen || isUserTypingInTextField()) {
        scheduleAutoScrollResume();
        return;
      }

      startGentleAutoScrollLoop();
    }, AUTO_SCROLL_RESUME_DELAY_MS);
  }

  function handleAutoScrollUserInterrupt() {
    if (!hasOpened) return;
    pauseGentleAutoScroll();
    scheduleAutoScrollResume();
  }

  function attachAutoScrollStopListeners() {
    if (autoScrollListenersBound) return;
    autoScrollListenersBound = true;
    AUTO_SCROLL_STOP_EVENTS.forEach((evt) => {
      window.addEventListener(evt, handleAutoScrollUserInterrupt, {
        capture: true,
        passive: true,
      });
    });
  }

  function scheduleGentleAutoScroll() {
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion || !hasOpened) return;

    attachAutoScrollStopListeners();

    window.clearTimeout(autoScrollStartTimer);
    window.clearTimeout(autoScrollResumeTimer);
    autoScrollResumeTimer = null;
    autoScrollStartTimer = window.setTimeout(() => {
      autoScrollStartTimer = null;
      if (!hasOpened) return;
      if (document.hidden) {
        scheduleAutoScrollResume();
        return;
      }
      startGentleAutoScrollLoop();
    }, 1150);
  }

  /**
   * Bắn pháo giấy nhẹ nhàng mang sắc xanh - vàng UTH (khi khách xác nhận RSVP tham dự)
   */
  function fireGraduationConfetti() {
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    if (typeof window.confetti !== "function") return;

    const uthColors = ["#004080", "#00529B", "#D4AF37", "#F59E0B", "#FFFFFF"];

    try {
      window.confetti({
        particleCount: 38,
        angle: 60,
        spread: 56,
        origin: { x: 0.1, y: 0.65 },
        colors: uthColors,
        scalar: 0.9,
      });

      window.setTimeout(() => {
        window.confetti({
          particleCount: 38,
          angle: 120,
          spread: 56,
          origin: { x: 0.9, y: 0.65 },
          colors: uthColors,
          scalar: 0.9,
        });
      }, 150);
    } catch (_err) {
      // Bỏ qua an toàn nếu Webview hạn chế canvas
    }
  }

  function clearOpenTransitionTimers() {
    window.clearTimeout(openTransitionFadeTimer);
    openTransitionFadeTimer = null;
    window.clearTimeout(openTransitionFinishTimer);
    openTransitionFinishTimer = null;
  }

  /**
   * Hiệu ứng mở phong bì: tấm thiệp trắng sáng dịu & trượt lên -> màn sáng kem chuyển cảnh -> hiện thiệp chính
   */
  function openInvitation() {
    if (hasOpened) return;
    clearOpenTransitionTimers();
    stopGentleAutoScroll();
    hasOpened = true;

    if (!musicManuallyMuted) {
      startBackgroundMusic();
    }

    const overlay = els.envelopeOverlay;
    const card = els.mainCard;

    if (
      overlay &&
      document.activeElement &&
      overlay.contains(document.activeElement)
    ) {
      document.activeElement.blur();
    }

    if (overlay) {
      overlay.classList.add("is-opening");
      overlay.inert = true;
    }

    // Giai đoạn 1 -> 2 (~380ms): ngay đỉnh ánh sáng chuyển cảnh, lộ dần thiệp chính và làm mờ dần phong bì
    openTransitionFadeTimer = window.setTimeout(() => {
      openTransitionFadeTimer = null;
      if (!hasOpened) return;

      document.body.classList.remove("is-cover-locked");
      if (card) {
        card.inert = false;
        card.classList.add("is-revealed");
      }
      if (overlay) {
        overlay.classList.add("is-fading-out");
      }

      window.scrollTo({ top: 0, behavior: "auto" });
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "auto" });
      });
      revealVisibleBlocks();
    }, 380);

    // Giai đoạn 3 (~920ms): hoàn tất chuyển cảnh, bật hiệu ứng ảnh & tự cuộn nhẹ
    openTransitionFinishTimer = window.setTimeout(() => {
      openTransitionFinishTimer = null;
      if (!hasOpened) return;

      if (overlay) {
        overlay.classList.add("is-opened");
        overlay.setAttribute("aria-hidden", "true");
      }
      window.scrollTo({ top: 0, behavior: "auto" });
      triggerOpeningHeroEffect();
      revealVisibleBlocks();
      scheduleGentleAutoScroll();
    }, 920);
  }

  /**
   * Đóng lại để xem lại phong bì từ đầu
   */
  function replayEnvelope() {
    hasOpened = false;
    clearOpenTransitionTimers();
    stopGentleAutoScroll();
    stopPhotoGlintLoop();
    stopGoldenShimmer();
    const hero = document.querySelector(".story-hero");
    if (hero) {
      hero.classList.remove("is-opening-reveal");
    }
    document.querySelectorAll(".reveal-block").forEach((el) => {
      el.classList.remove("is-visible", "is-above");
    });
    const overlay = els.envelopeOverlay;
    const card = els.mainCard;

    if (card) {
      card.classList.remove("is-revealed");
      card.inert = true;
    }
    if (overlay) {
      overlay.inert = false;
      overlay.removeAttribute("aria-hidden");
      overlay.classList.remove("is-opened", "is-opening", "is-fading-out");
    }
    document.body.classList.add("is-cover-locked");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function getMapsUrl() {
    const directUrl =
      typeof config.mapsUrl === "string" ? config.mapsUrl.trim() : "";
    if (directUrl) return directUrl;
    const query = config.mapsQuery || config.locationDisplay || "UTH";
    return (
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(query)
    );
  }

  /**
   * Sao chép chuỗi vào clipboard và hiển thị phản hồi tạm thời trên nút bấm
   */
  async function copyWithLabelFeedback(
    text,
    labelEl,
    defaultLabel,
    successLabel
  ) {
    if (!text || !labelEl) return;
    const ok = await copyText(text);
    labelEl.textContent = ok ? successLabel : text;
    window.clearTimeout(copyResetTimers.get(labelEl));
    const timerId = window.setTimeout(() => {
      labelEl.textContent = defaultLabel;
    }, 2400);
    copyResetTimers.set(labelEl, timerId);
  }

  function handleCopyAddress() {
    const addr = config.copyAddressText || config.locationDisplay || "";
    return copyWithLabelFeedback(
      addr,
      els.copyAddressLabel,
      "Sao chép địa chỉ đặt xe",
      "Đã sao chép địa chỉ ✓"
    );
  }

  function handleCopyMapsUrl() {
    return copyWithLabelFeedback(
      getMapsUrl(),
      els.copyMapsLabel,
      "Sao chép link bản đồ",
      "Đã sao chép link bản đồ ✓"
    );
  }

  /* ========================================================================
     2. RSVP & DÒNG LỜI CHÚC MỜ CHẠY NGANG (TRÁI -> PHẢI) TRÊN ĐẦU ALBUM
     ======================================================================== */

  function isPlaceholderEndpoint(url) {
    return (
      !url ||
      url.includes("YOUR_GOOGLE_APPS_SCRIPT") ||
      url.includes("PASTE_YOUR")
    );
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || 10000;
    if (typeof AbortController !== "function") {
      return fetch(url, options);
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), ms);
    try {
      return await fetch(
        url,
        Object.assign({}, options, { signal: controller.signal })
      );
    } finally {
      window.clearTimeout(timer);
    }
  }

  function normalizeGuestName(rawName) {
    return String(rawName || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeWishText(rawWish) {
    return String(rawWish || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getGuestPersonId(name) {
    return normalizeGuestName(name).toLowerCase();
  }

  const MARQUEE_LANE_PROFILES = [
    { opacity: "0.74", blur: "0.65px", speed: 1.12 },
    { opacity: "0.9", blur: "0.38px", speed: 0.96 },
    { opacity: "1", blur: "0.24px", speed: 1.04 },
    { opacity: "0.88", blur: "0.42px", speed: 0.92 },
    { opacity: "0.76", blur: "0.6px", speed: 1.08 },
  ];

  function getRandomMarqueeRepeatMs() {
    const rawMin = Number(config.wishMarqueeRepeatMinSec);
    const rawMax = Number(config.wishMarqueeRepeatMaxSec);
    const minSec = Number.isFinite(rawMin) && rawMin >= 1 ? rawMin : 4;
    const maxSec =
      Number.isFinite(rawMax) && rawMax >= minSec ? rawMax : Math.max(6, minSec);
    const randomSec = minSec + Math.random() * (maxSec - minSec);
    return Math.round(randomSec * 1000);
  }

  function readJsonArrayFromStorage(storageKey) {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function recordSeenInvitedGuest(rawName) {
    const cleaned = normalizeGuestName(rawName);
    if (!cleaned) return;
    const defaultName = normalizeGuestName(config.defaultGuestName || "Bạn").toLowerCase();
    if (cleaned.toLowerCase() === defaultName) return;

    const existing = readJsonArrayFromStorage(INVITED_SEEN_STORAGE_KEY);
    const lower = cleaned.toLowerCase();
    if (!existing.some((n) => normalizeGuestName(n).toLowerCase() === lower)) {
      existing.push(cleaned);
      try {
        window.localStorage.setItem(
          INVITED_SEEN_STORAGE_KEY,
          JSON.stringify(existing)
        );
      } catch (_err) {
        // Bỏ qua an toàn nếu trình duyệt chặn localStorage
      }
    }
  }

  function saveMarqueeWishesToStorage() {
    const wishesOnly = [];
    marqueePool.forEach((entry) => {
      if (entry.wish) {
        wishesOnly.push({ name: entry.name, wish: entry.wish });
      }
    });
    try {
      window.localStorage.setItem(
        WISHES_STORAGE_KEY,
        JSON.stringify(wishesOnly)
      );
    } catch (_err) {
      // Bỏ qua an toàn nếu trình duyệt chặn localStorage
    }
  }

  function renderFloatItemContent(el, entry) {
    if (!el || !entry) return;
    el.textContent = "";
    el.classList.toggle("is-guest-only", !entry.wish);

    const dot = document.createElement("span");
    dot.className = "wish-marquee-dot";
    dot.setAttribute("aria-hidden", "true");
    dot.textContent = "✦";
    el.appendChild(dot);

    const nameEl = document.createElement("strong");
    nameEl.className = "wish-marquee-name";
    nameEl.textContent = entry.name;
    el.appendChild(nameEl);

    if (entry.wish) {
      const sepEl = document.createElement("span");
      sepEl.className = "wish-marquee-sep";
      sepEl.textContent = " - ";

      const wishEl = document.createElement("span");
      wishEl.className = "wish-marquee-text";
      wishEl.textContent = entry.wish;

      el.appendChild(sepEl);
      el.appendChild(wishEl);
    }
  }

  function upsertMarqueePerson(rawName, rawWish, options) {
    const opts = options || {};
    const name = normalizeGuestName(rawName);
    const wish = normalizeWishText(rawWish);
    if (!name) return null;

    const defaultName = normalizeGuestName(config.defaultGuestName || "Bạn").toLowerCase();
    if (!wish && name.toLowerCase() === defaultName) return null;

    const id = getGuestPersonId(name);
    let entry = marqueePool.get(id);

    if (entry) {
      entry.name = name;
      if (wish || opts.allowClearWish) {
        entry.wish = wish;
      }
      // Nếu người này đang trôi trên màn hình, cập nhật ngay tại chỗ (không tạo bản trùng)
      if (entry.activeEl) {
        renderFloatItemContent(entry.activeEl, entry);
      } else if (opts.prioritizeNow) {
        entry.nextEligibleAt = 0;
        marqueeQueueIds = [
          id,
          ...marqueeQueueIds.filter((queuedId) => queuedId !== id),
        ];
        marqueeCursor = 0;
      }
      return entry;
    }

    entry = {
      id,
      name,
      wish,
      activeEl: null,
      activeFinishTimer: null,
      nextEligibleAt: 0,
      lastLane: -1,
    };
    marqueePool.set(id, entry);
    if (opts.prioritizeNow) {
      marqueeQueueIds.unshift(id);
      marqueeCursor = 0;
    } else {
      marqueeQueueIds.push(id);
    }
    return entry;
  }

  function ensureMarqueeLanes(desiredCount) {
    if (!els.wishMarqueeLanes) return;
    if (marqueeLaneEls.length === desiredCount) return;

    // Thu gọn an toàn nếu đổi từ 4 -> 5 dòng mà không phá các phần tử đang trôi
    if (marqueeLaneEls.length < desiredCount) {
      for (let i = marqueeLaneEls.length; i < desiredCount; i += 1) {
        const profile =
          MARQUEE_LANE_PROFILES[i % MARQUEE_LANE_PROFILES.length];
        const laneEl = document.createElement("div");
        laneEl.className = "wish-marquee-lane";
        laneEl.style.setProperty("--lane-opacity", profile.opacity);
        laneEl.style.setProperty("--lane-blur", profile.blur);
        els.wishMarqueeLanes.appendChild(laneEl);
        marqueeLaneEls.push(laneEl);
        marqueeLaneFreeAt.push(0);
      }
    }
  }

  function renderReducedMotionMarquee() {
    if (!els.wishMarqueeLanes) return;
    els.wishMarqueeLanes.textContent = "";
    marqueeLaneEls = [];
    marqueeLaneFreeAt = [];
    marqueeLaneBag = [];
    const frag = document.createDocumentFragment();
    marqueeQueueIds.forEach((id) => {
      const entry = marqueePool.get(id);
      if (!entry) return;
      const lane = document.createElement("div");
      lane.className = "wish-marquee-lane";
      const item = document.createElement("span");
      item.className = "wish-float-item";
      renderFloatItemContent(item, entry);
      lane.appendChild(item);
      frag.appendChild(lane);
    });
    els.wishMarqueeLanes.appendChild(frag);
  }

  function refillMarqueeLaneBag(count) {
    const nextBag = [];
    for (let i = 0; i < count; i += 1) {
      nextBag.push(i);
    }
    for (let i = nextBag.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = nextBag[i];
      nextBag[i] = nextBag[j];
      nextBag[j] = tmp;
    }
    if (nextBag.length > 1 && nextBag[0] === marqueeLastLane) {
      const swapIdx = 1 + Math.floor(Math.random() * (nextBag.length - 1));
      const tmp = nextBag[0];
      nextBag[0] = nextBag[swapIdx];
      nextBag[swapIdx] = tmp;
    }
    marqueeLaneBag = nextBag;
  }

  function pickAvailableLane(entry, now) {
    const count = marqueeLaneEls.length;
    if (count === 0) return -1;

    if (marqueeLaneBag.length === 0) {
      refillMarqueeLaneBag(count);
    }

    const isFree = (idx) => (marqueeLaneFreeAt[idx] || 0) <= now;

    // Ưu tiên rút từ túi 5 dòng đã xáo trộn ngẫu nhiên để luôn phủ đều cả 5 dòng 1..5
    let bagPos = marqueeLaneBag.findIndex(
      (idx) => isFree(idx) && idx !== marqueeLastLane && idx !== entry.lastLane
    );
    if (bagPos === -1) {
      bagPos = marqueeLaneBag.findIndex(
        (idx) => isFree(idx) && idx !== marqueeLastLane
      );
    }
    if (bagPos === -1) {
      bagPos = marqueeLaneBag.findIndex((idx) => isFree(idx));
    }
    if (bagPos !== -1) {
      return marqueeLaneBag.splice(bagPos, 1)[0];
    }

    const candidates = [];
    for (let i = 0; i < count; i += 1) {
      if (isFree(i)) {
        candidates.push(i);
      }
    }
    if (candidates.length === 0) return -1;

    const preferred = candidates.filter(
      (idx) => idx !== entry.lastLane && idx !== marqueeLastLane
    );
    const pool =
      preferred.length > 0
        ? preferred
        : candidates.filter((idx) => idx !== marqueeLastLane);
    const list = pool.length > 0 ? pool : candidates;
    return list[Math.floor(Math.random() * list.length)];
  }

  function launchFloatingEntry(entry, laneIdx, now) {
    const laneEl = marqueeLaneEls[laneIdx];
    if (!laneEl || entry.activeEl) return;

    const stageW =
      (els.wishMarquee && els.wishMarquee.clientWidth) ||
      Math.min(window.innerWidth || 900, 916);
    const charLen =
      entry.name.length + (entry.wish ? entry.wish.length + 3 : 2);
    const estItemW = Math.max(96, charLen * 9 + 36);
    const endX = stageW + 56;
    const totalTravel = stageW + estItemW + 72;

    const profile =
      MARQUEE_LANE_PROFILES[laneIdx % MARQUEE_LANE_PROFILES.length];
    const baseMs = Math.max(8500, Math.min(12500, (totalTravel / 96) * 1000));
    const durationMs = Math.round(baseMs * profile.speed);
    const repeatDelayMs = getRandomMarqueeRepeatMs();

    const itemEl = document.createElement("span");
    itemEl.className = "wish-float-item";
    itemEl.style.setProperty("--float-duration", `${durationMs}ms`);
    itemEl.style.setProperty("--float-end-x", `${endX}px`);
    renderFloatItemContent(itemEl, entry);

    entry.activeEl = itemEl;
    entry.lastLane = laneIdx;
    entry.nextEligibleAt = now + durationMs + repeatDelayMs;
    marqueeLastLane = laneIdx;

    const clearanceMs = Math.round(
      ((estItemW + 90) / Math.max(1, totalTravel)) * durationMs
    );
    marqueeLaneFreeAt[laneIdx] = now + Math.max(1200, clearanceMs);

    const staggerMs =
      marqueePool.size <= 3
        ? 1600 + Math.round(Math.random() * 700)
        : 900 + Math.round(Math.random() * 600);
    marqueeNextGlobalLaunchAt = now + staggerMs;

    function finishEntry() {
      if (entry.activeFinishTimer) {
        window.clearTimeout(entry.activeFinishTimer);
        entry.activeFinishTimer = null;
      }
      if (entry.activeEl === itemEl) {
        entry.activeEl = null;
        entry.nextEligibleAt = Date.now() + getRandomMarqueeRepeatMs();
      }
      if (itemEl.parentNode) {
        itemEl.parentNode.removeChild(itemEl);
      }
    }

    itemEl.addEventListener("animationend", finishEntry);
    entry.activeFinishTimer = window.setTimeout(finishEntry, durationMs + 250);
    laneEl.appendChild(itemEl);
  }

  function tickMarqueeScheduler() {
    marqueeSchedulerTimer = null;
    if (!els.wishMarquee || els.wishMarquee.hidden || marqueePool.size === 0) {
      return;
    }

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    if (!document.hidden) {
      const now = Date.now();
      if (now >= marqueeNextGlobalLaunchAt) {
        const total = marqueeQueueIds.length;
        for (let step = 0; step < total; step += 1) {
          const idx = (marqueeCursor + step) % total;
          const entry = marqueePool.get(marqueeQueueIds[idx]);
          if (!entry || entry.activeEl || now < entry.nextEligibleAt) {
            continue;
          }
          const laneIdx = pickAvailableLane(entry, now);
          if (laneIdx === -1) break;
          launchFloatingEntry(entry, laneIdx, now);
          marqueeCursor = (idx + 1) % total;
          break;
        }
      }
    }

    marqueeSchedulerTimer = window.setTimeout(tickMarqueeScheduler, 400);
  }

  function refreshWishMarqueeStage(immediateTick) {
    if (!els.wishMarquee || !els.wishMarqueeLanes) return;

    if (marqueePool.size === 0) {
      if (marqueeSchedulerTimer) {
        window.clearTimeout(marqueeSchedulerTimer);
        marqueeSchedulerTimer = null;
      }
      els.wishMarquee.hidden = true;
      return;
    }

    els.wishMarquee.hidden = false;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      renderReducedMotionMarquee();
      revealVisibleBlocks();
      return;
    }

    ensureMarqueeLanes(5);
    revealVisibleBlocks();

    if (immediateTick) {
      marqueeNextGlobalLaunchAt = 0;
      if (marqueeSchedulerTimer) {
        window.clearTimeout(marqueeSchedulerTimer);
        marqueeSchedulerTimer = null;
      }
      tickMarqueeScheduler();
    } else if (!marqueeSchedulerTimer) {
      tickMarqueeScheduler();
    }
  }

  function syncGuestWishToMarquee(_storageKey, name, wish) {
    recordSeenInvitedGuest(name);
    upsertMarqueePerson(name, wish, {
      allowClearWish: true,
      prioritizeNow: true,
    });
    saveMarqueeWishesToStorage();
    refreshWishMarqueeStage(true);
  }

  function seedInvitedGuestsAndLocalWishes() {
    // 1) Danh sách khách mời cấu hình sẵn trong config.js
    if (Array.isArray(config.invitedGuests)) {
      config.invitedGuests.forEach((guest) => {
        if (typeof guest === "string") {
          upsertMarqueePerson(guest, "");
        } else if (guest && typeof guest === "object") {
          upsertMarqueePerson(guest.name || guest.ten, guest.wish || "");
        }
      });
    }

    // 2) Danh sách khách đã tạo link trong trang tao-link.html
    readJsonArrayFromStorage(INVITE_HISTORY_STORAGE_KEY).forEach((item) => {
      if (item && item.ten) {
        upsertMarqueePerson(item.ten, "");
      }
    });

    // 3) Các khách mở link cá nhân hóa ?ten=... đã ghi nhận
    if (currentGuestContext.rawTen) {
      recordSeenInvitedGuest(currentGuestContext.rawTen);
    }
    readJsonArrayFromStorage(INVITED_SEEN_STORAGE_KEY).forEach((guestName) => {
      upsertMarqueePerson(guestName, "");
    });

    // 4) Tất cả RSVP & lời chúc đã lưu cục bộ (lời chúc tự ghép vào đúng tên người đó)
    const rsvpStore = loadRsvpStore();
    Object.keys(rsvpStore).forEach((storageKey) => {
      const record = rsvpStore[storageKey];
      if (record && record.name) {
        upsertMarqueePerson(record.name, record.wish || "");
      }
    });

    readJsonArrayFromStorage(WISHES_STORAGE_KEY).forEach((item) => {
      if (item && item.name) {
        upsertMarqueePerson(item.name, item.wish || "");
      }
    });
  }

  function removeMarqueePerson(id) {
    const entry = marqueePool.get(id);
    if (!entry) return;
    if (entry.activeFinishTimer) {
      window.clearTimeout(entry.activeFinishTimer);
      entry.activeFinishTimer = null;
    }
    if (entry.activeEl && entry.activeEl.parentNode) {
      entry.activeEl.parentNode.removeChild(entry.activeEl);
    }
    entry.activeEl = null;
    marqueePool.delete(id);
    marqueeQueueIds = marqueeQueueIds.filter((queuedId) => queuedId !== id);
    if (marqueeQueueIds.length === 0 || marqueeCursor >= marqueeQueueIds.length) {
      marqueeCursor = 0;
    }
  }

  async function setupWishMarquee() {
    if (!els.wishMarquee || !els.wishMarqueeLanes) return;

    seedInvitedGuestsAndLocalWishes();
    refreshWishMarqueeStage(true);

    if (isPlaceholderEndpoint(RSVP_ENDPOINT)) return;

    try {
      const separator = RSVP_ENDPOINT.includes("?") ? "&" : "?";
      const response = await fetchWithTimeout(
        `${RSVP_ENDPOINT}${separator}action=wishes`,
        { method: "GET" },
        10000
      );
      if (!response.ok) return;
      const data = await response.json();
      const serverList = Array.isArray(data)
        ? data
        : Array.isArray(data && data.wishes)
          ? data.wishes
          : null;
      if (!serverList) return;

      const serverInvitedList = Array.isArray(data && data.invitedGuests)
        ? data.invitedGuests
        : [];

      const serverIds = new Set();
      serverList.forEach((item) => {
        if (item && item.name) {
          const id = getGuestPersonId(item.name);
          if (id) serverIds.add(id);
        }
      });
      serverInvitedList.forEach((item) => {
        const guestName =
          typeof item === "string" ? item : item && (item.name || item.ten);
        if (guestName) {
          const id = getGuestPersonId(guestName);
          if (id) serverIds.add(id);
        }
      });

      const localProtectedIds = new Set();
      const localRsvpWishIds = new Set();

      if (Array.isArray(config.invitedGuests)) {
        config.invitedGuests.forEach((guest) => {
          const n =
            typeof guest === "string"
              ? guest
              : guest && (guest.name || guest.ten);
          if (n) localProtectedIds.add(getGuestPersonId(n));
        });
      }

      readJsonArrayFromStorage(INVITE_HISTORY_STORAGE_KEY).forEach((item) => {
        if (item && item.ten) localProtectedIds.add(getGuestPersonId(item.ten));
      });

      readJsonArrayFromStorage(INVITED_SEEN_STORAGE_KEY).forEach((guestName) => {
        if (guestName) localProtectedIds.add(getGuestPersonId(guestName));
      });

      const rsvpStore = loadRsvpStore();
      Object.keys(rsvpStore).forEach((storageKey) => {
        const record = rsvpStore[storageKey];
        if (record && record.name) {
          const rid = getGuestPersonId(record.name);
          localProtectedIds.add(rid);
          if (normalizeWishText(record.wish)) {
            localRsvpWishIds.add(rid);
          }
        }
      });

      // Tự động dọn những mục từng cache từ Google Sheets nhưng nay đã bị xóa khỏi Sheets
      Array.from(marqueePool.keys()).forEach((id) => {
        if (!serverIds.has(id) && !localProtectedIds.has(id)) {
          removeMarqueePerson(id);
        } else if (!serverIds.has(id) && !localRsvpWishIds.has(id)) {
          const entry = marqueePool.get(id);
          if (entry && entry.wish) {
            entry.wish = "";
            if (entry.activeEl) {
              renderFloatItemContent(entry.activeEl, entry);
            }
          }
        }
      });

      // Đồng bộ danh sách khách đã tạo link trên mọi trình duyệt (không đè lời chúc)
      serverInvitedList.forEach((item) => {
        const guestName =
          typeof item === "string" ? item : item && (item.name || item.ten);
        if (guestName) {
          upsertMarqueePerson(guestName, "");
        }
      });

      serverList.forEach((item) => {
        if (item && item.name) {
          upsertMarqueePerson(item.name, item.wish || "");
        }
      });

      saveMarqueeWishesToStorage();
      refreshWishMarqueeStage(false);
    } catch (_err) {
      // Giữ danh sách khách mời & lời chúc cục bộ nếu mất kết nối
    }
  }

  function syncRsvpQuestionHeading(rawName) {
    const cleaned = String(rawName || "")
      .replace(/\s+/g, " ")
      .trim();
    if (els.rsvpGuestNameDisplay && els.rsvpQuestionSuffix) {
      if (cleaned) {
        els.rsvpGuestNameDisplay.textContent = cleaned;
        els.rsvpGuestNameDisplay.hidden = false;
        els.rsvpQuestionSuffix.textContent = ", bạn sẽ tham dự chứ?";
      } else {
        els.rsvpGuestNameDisplay.textContent = "";
        els.rsvpGuestNameDisplay.hidden = true;
        els.rsvpQuestionSuffix.textContent = "Bạn sẽ tham dự chứ?";
      }
    }
  }

  function getSelectedRsvpStatus() {
    if (!els.rsvpForm) return "Chắc chắn đến";
    const checked = els.rsvpForm.querySelector(
      'input[name="rsvpStatus"]:checked'
    );
    return checked ? checked.value : "Chắc chắn đến";
  }

  function isAttendingStatus(status) {
    return status !== DECLINE_STATUS;
  }

  function loadRsvpStore() {
    try {
      const raw = window.localStorage.getItem(RSVP_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch (_err) {
      return {};
    }
  }

  function saveRsvpRecord(record) {
    try {
      const store = loadRsvpStore();
      store[currentGuestContext.storageKey] = record;
      window.localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(store));
    } catch (_err) {
      // Bỏ qua an toàn nếu trình duyệt chặn localStorage
    }
  }

  function getSavedRsvpRecord() {
    const store = loadRsvpStore();
    return store[currentGuestContext.storageKey] || null;
  }

  function createSummaryRow(label, value) {
    const row = document.createElement("div");
    row.className = "rsvp-summary-row";

    const dt = document.createElement("dt");
    dt.textContent = label;

    const dd = document.createElement("dd");
    dd.textContent = value;

    row.appendChild(dt);
    row.appendChild(dd);
    return row;
  }

  function renderConfirmedState(record) {
    if (
      !els.rsvpForm ||
      !els.rsvpConfirmedBox ||
      !els.rsvpThankText ||
      !els.rsvpSummaryList
    ) {
      return;
    }

    const attending = isAttendingStatus(record.status);
    els.rsvpThankText.textContent = attending
      ? `Cảm ơn ${record.name} đã xác nhận tham dự! Phong rất mong được gặp bạn và chụp hình lưu niệm tại buổi lễ.`
      : `Cảm ơn ${record.name} đã gửi phản hồi và lời nhắn! Dù chưa kịp ghé buổi lễ, Phong vẫn rất trân trọng tình cảm của bạn.`;

    els.rsvpSummaryList.textContent = "";
    const fragment = document.createDocumentFragment();
    fragment.appendChild(createSummaryRow("Khách mời", record.name));
    fragment.appendChild(createSummaryRow("Trạng thái", record.status));
    if (record.wish) {
      fragment.appendChild(createSummaryRow("Lời chúc", record.wish));
    }
    els.rsvpSummaryList.appendChild(fragment);

    els.rsvpForm.hidden = true;
    els.rsvpConfirmedBox.hidden = false;
    revealVisibleBlocks();
  }

  function populateFormFromRecord(record) {
    if (!els.rsvpForm || !record) return;
    if (els.rsvpName) els.rsvpName.value = record.name || "";

    const radios = els.rsvpForm.querySelectorAll('input[name="rsvpStatus"]');
    radios.forEach((radio) => {
      radio.checked = radio.value === record.status;
    });

    if (els.rsvpWish) {
      els.rsvpWish.value = record.wish || "";
    }
  }

  async function submitRsvpPayload(payload) {
    if (isPlaceholderEndpoint(RSVP_ENDPOINT)) {
      await new Promise((resolve) => window.setTimeout(resolve, 800));
      return { simulated: true };
    }

    const response = await fetchWithTimeout(
      RSVP_ENDPOINT,
      {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      },
      10000
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    let parsedData = null;
    try {
      parsedData = await response.json();
    } catch (_parseErr) {
      // Nếu endpoint trả text không phải JSON nhưng HTTP 200 thì vẫn coi là thành công
    }

    if (parsedData && parsedData.status === "error") {
      throw new Error(parsedData.message || "Apps Script error");
    }

    return { simulated: false };
  }

  async function handleRsvpSubmit(event) {
    event.preventDefault();
    if (!els.rsvpForm || !els.rsvpName || !els.rsvpSubmitBtn) return;

    const name =
      (els.rsvpName ? els.rsvpName.value : "").replace(/\s+/g, " ").trim() ||
      currentGuestContext.rawTen;
    if (!name) {
      if (els.rsvpNameField) els.rsvpNameField.hidden = false;
      els.rsvpName.classList.add("is-invalid");
      if (els.rsvpNameError) els.rsvpNameError.hidden = false;
      els.rsvpName.focus();
      return;
    }

    els.rsvpName.classList.remove("is-invalid");
    if (els.rsvpNameError) els.rsvpNameError.hidden = true;
    if (els.rsvpSubmitError) els.rsvpSubmitError.hidden = true;

    const status = getSelectedRsvpStatus();
    const attending = isAttendingStatus(status);
    const guests = attending ? 1 : 0;
    const wish = els.rsvpWish ? els.rsvpWish.value.trim() : "";

    const payload = {
      salutation: currentGuestContext.xung,
      name,
      status,
      guests,
      wish,
      submittedAt: new Date().toISOString(),
    };

    const originalLabel = els.rsvpSubmitBtn.textContent;
    els.rsvpSubmitBtn.disabled = true;
    els.rsvpSubmitBtn.textContent = "Đang gửi xác nhận...";

    try {
      await submitRsvpPayload(payload);
      saveRsvpRecord(payload);
      renderConfirmedState(payload);
      syncGuestWishToMarquee(currentGuestContext.storageKey, name, wish);
      if (attending) {
        fireGraduationConfetti();
      }
    } catch (_err) {
      if (els.rsvpSubmitError) els.rsvpSubmitError.hidden = false;
    } finally {
      els.rsvpSubmitBtn.disabled = false;
      els.rsvpSubmitBtn.textContent = originalLabel;
    }
  }

  function setupRsvpSection() {
    if (!els.rsvpForm) return;

    if (els.rsvpName) {
      els.rsvpName.addEventListener("input", () => {
        els.rsvpName.classList.remove("is-invalid");
        if (els.rsvpNameError) els.rsvpNameError.hidden = true;
        syncRsvpQuestionHeading(els.rsvpName.value);
      });
    }

    els.rsvpForm.addEventListener("submit", handleRsvpSubmit);

    if (els.rsvpEditBtn) {
      els.rsvpEditBtn.addEventListener("click", () => {
        const saved = getSavedRsvpRecord();
        if (saved) populateFormFromRecord(saved);
        if (els.rsvpConfirmedBox) els.rsvpConfirmedBox.hidden = true;
        els.rsvpForm.hidden = false;
        revealVisibleBlocks();
      });
    }

    const saved = getSavedRsvpRecord();
    if (saved) {
      renderConfirmedState(saved);
    }
  }

  /* ========================================================================
     3. ALBUM ẢNH SAU BUỔI LỄ & LIGHTBOX
     ======================================================================== */

  function renderLightboxSlide(index) {
    if (!els.lightboxImg || !els.lightboxFallback || !els.lightboxCaption) {
      return;
    }
    const total = ALBUM_HIGHLIGHT_IMAGES.length;
    if (total === 0) return;

    lightboxIndex = ((index % total) + total) % total;
    const src = ALBUM_HIGHLIGHT_IMAGES[lightboxIndex];

    els.lightboxImg.hidden = true;
    els.lightboxFallback.hidden = false;
    if (els.lightboxFallbackText) {
      els.lightboxFallbackText.textContent = `Khung ảnh xem trước #${lightboxIndex + 1} (${src}) — Chưa có file ảnh cục bộ. Bấm "Xem trọn bộ Album ảnh HD" để mở toàn bộ ảnh gốc.`;
    }
    els.lightboxCaption.textContent = `Khoảnh khắc tốt nghiệp ${lightboxIndex + 1} / ${total}`;

    els.lightboxImg.onload = () => {
      if (els.lightboxImg.naturalWidth > 0) {
        els.lightboxImg.hidden = false;
        els.lightboxFallback.hidden = true;
      }
    };
    els.lightboxImg.onerror = () => {
      els.lightboxImg.hidden = true;
      els.lightboxFallback.hidden = false;
    };
    els.lightboxImg.src = src;
    if (els.lightboxImg.complete) {
      if (els.lightboxImg.naturalWidth > 0) {
        els.lightboxImg.hidden = false;
        els.lightboxFallback.hidden = true;
      } else {
        els.lightboxImg.hidden = true;
        els.lightboxFallback.hidden = false;
      }
    }
  }

  function openLightbox(index, triggerEl) {
    if (!els.photoLightbox) return;
    lastTriggerEl = triggerEl || document.activeElement;
    renderLightboxSlide(index);
    if (els.mainCard) els.mainCard.inert = true;
    if (els.musicToggleBtn) els.musicToggleBtn.inert = true;
    els.photoLightbox.hidden = false;
    if (els.lightboxClose) els.lightboxClose.focus();
  }

  function closeLightbox() {
    if (!els.photoLightbox || els.photoLightbox.hidden) return;
    els.photoLightbox.hidden = true;
    if (els.mainCard) els.mainCard.inert = false;
    if (els.musicToggleBtn) els.musicToggleBtn.inert = false;
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
      lastTriggerEl.focus();
    }
  }

  function setupAlbumSection() {
    if (!els.albumEmptyState || !els.albumReadyState) return;
    const albumUrl = String(PHOTO_ALBUM_URL || "").trim();

    if (!albumUrl) {
      els.albumEmptyState.hidden = false;
      els.albumReadyState.hidden = true;
      return;
    }

    els.albumEmptyState.hidden = true;
    els.albumReadyState.hidden = false;

    if (els.btnOpenAlbum) {
      els.btnOpenAlbum.href = albumUrl;
    }

    if (els.albumPreviewGrid) {
      els.albumPreviewGrid.textContent = "";
      const fragment = document.createDocumentFragment();

      ALBUM_HIGHLIGHT_IMAGES.forEach((imgPath, index) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "album-thumb-btn";
        btn.setAttribute(
          "aria-label",
          `Phóng to ảnh kỷ niệm ${index + 1}`
        );

        const img = document.createElement("img");
        img.className = "album-thumb-img";
        img.src = imgPath;
        img.alt = `Khoảnh khắc tốt nghiệp ${index + 1}`;
        img.loading = "lazy";

        img.addEventListener("load", () => {
          if (img.naturalWidth > 0) btn.classList.add("has-image");
        });
        img.addEventListener("error", () => {
          btn.classList.remove("has-image");
        });

        const fallback = document.createElement("span");
        fallback.className = "album-thumb-fallback";
        fallback.textContent = `Khoảnh khắc #${index + 1}`;

        btn.appendChild(img);
        btn.appendChild(fallback);
        btn.addEventListener("click", () => openLightbox(index, btn));
        fragment.appendChild(btn);
      });

      els.albumPreviewGrid.appendChild(fragment);
    }

    if (els.lightboxClose) {
      els.lightboxClose.addEventListener("click", closeLightbox);
    }
    if (els.lightboxPrev) {
      els.lightboxPrev.addEventListener("click", () =>
        renderLightboxSlide(lightboxIndex - 1)
      );
    }
    if (els.lightboxNext) {
      els.lightboxNext.addEventListener("click", () =>
        renderLightboxSlide(lightboxIndex + 1)
      );
    }
    if (els.photoLightbox) {
      els.photoLightbox.addEventListener("click", (event) => {
        if (event.target === els.photoLightbox) {
          closeLightbox();
        }
      });
    }
    document.addEventListener("keydown", (event) => {
      if (!els.photoLightbox || els.photoLightbox.hidden) return;
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") renderLightboxSlide(lightboxIndex - 1);
      if (event.key === "ArrowRight") renderLightboxSlide(lightboxIndex + 1);
    });
  }

  let revealTickScheduled = false;

  function evaluateBlockRevealState(el, vh, isDesktopSpread, atTop, atBottom) {
    if (!el || el.hidden || el.offsetParent === null) {
      return { visible: false, above: false };
    }
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0 && rect.width <= 0) {
      return { visible: false, above: false };
    }

    // Luôn giữ sắc nét khối chứa ô đang nhập liệu (tránh mờ khi mở bàn phím)
    if (
      document.activeElement &&
      typeof el.contains === "function" &&
      el.contains(document.activeElement)
    ) {
      return { visible: true, above: false };
    }

    // Desktop >= 860px: cột phải màn hình đầu (.hero-editorial-side) giữ rõ khi ở đầu trang
    if (
      isDesktopSpread &&
      atTop &&
      typeof el.closest === "function" &&
      el.closest(".hero-editorial-side") &&
      rect.top >= -8 &&
      rect.bottom <= vh + 24
    ) {
      return { visible: true, above: false };
    }

    // Cuối trang: luôn làm rõ các khối cuối trang đang trong vùng nhìn
    if (atBottom && rect.top < vh && rect.bottom > vh * 0.18) {
      return { visible: true, above: false };
    }

    const wasVisible = el.classList.contains("is-visible");
    const centerY = (rect.top + rect.bottom) * 0.5;
    const isShort = rect.height <= vh * 0.34;

    // Siêu sát mép trên: chỉ mờ nhẹ khi khối đã bắt đầu trượt khuất qua mép trên
    const goneAbove = wasVisible
      ? rect.top < -14 && rect.bottom < vh * 0.22
      : rect.top < -4 && rect.bottom < vh * 0.28;

    if (goneAbove) {
      return { visible: false, above: true };
    }

    // Siêu sát mép dưới: chỉ mờ nhẹ khi khối còn chạm/khuất sát mép dưới màn hình
    const stillBelow = isShort
      ? wasVisible
        ? rect.bottom > vh + 14
        : rect.bottom > vh - 4
      : wasVisible
        ? rect.top > vh * 0.92
        : rect.top > vh * 0.82 && centerY > vh * 0.94;

    if (stillBelow) {
      return { visible: false, above: false };
    }

    return { visible: true, above: false };
  }

  function revealVisibleBlocks() {
    if (document.body.classList.contains("is-cover-locked")) return;

    const blocks = document.querySelectorAll(".reveal-block");
    if (blocks.length === 0) return;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      blocks.forEach((el) => {
        el.classList.add("is-visible");
        el.classList.remove("is-above");
      });
      return;
    }

    const vh =
      window.innerHeight || document.documentElement.clientHeight || 800;
    const isDesktopSpread =
      window.matchMedia && window.matchMedia("(min-width: 860px)").matches;
    const scrollY = window.scrollY || 0;
    const docHeight = document.documentElement.scrollHeight || 0;
    const atTop = scrollY <= 10;
    const atBottom = scrollY + vh >= docHeight - 8;

    let anyOnScreenVisible = false;
    let closestOnScreen = null;
    let closestDist = Infinity;
    const focusY = vh * 0.48;

    blocks.forEach((el) => {
      const state = evaluateBlockRevealState(
        el,
        vh,
        isDesktopSpread,
        atTop,
        atBottom
      );
      el.classList.toggle("is-visible", state.visible);
      el.classList.toggle("is-above", !state.visible && state.above);

      if (!el.hidden && el.offsetParent !== null) {
        const rect = el.getBoundingClientRect();
        const inViewport =
          rect.height > 0 && rect.bottom > 24 && rect.top < vh - 24;
        if (inViewport) {
          if (state.visible) {
            anyOnScreenVisible = true;
          } else {
            const centerY = (rect.top + rect.bottom) * 0.5;
            const dist = Math.abs(centerY - focusY);
            if (dist < closestDist) {
              closestDist = dist;
              closestOnScreen = el;
            }
          }
        }
      }
    });

    // Bảo đảm không bao giờ xảy ra tình trạng mờ cả màn hình khi đang cuộn qua vùng trống giữa 2 phần
    const heroCard = document.querySelector(".hero-card-graphic");
    const heroCardCoversScreen =
      heroCard &&
      heroCard.getBoundingClientRect().bottom > vh * 0.55 &&
      heroCard.getBoundingClientRect().top < vh * 0.45;

    if (!anyOnScreenVisible && !heroCardCoversScreen && closestOnScreen) {
      closestOnScreen.classList.add("is-visible");
      closestOnScreen.classList.remove("is-above");
    }
  }

  function scheduleRevealCheck() {
    if (revealTickScheduled) return;
    revealTickScheduled = true;
    window.requestAnimationFrame(() => {
      revealTickScheduled = false;
      revealVisibleBlocks();
    });
  }

  function setupScrollReveal() {
    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      document.querySelectorAll(".reveal-block").forEach((el) => {
        el.classList.add("is-visible");
      });
      return;
    }

    window.addEventListener("scroll", scheduleRevealCheck, { passive: true });
    window.addEventListener("resize", scheduleRevealCheck, { passive: true });
    revealVisibleBlocks();
  }

  function bindEvents() {
    if (els.innerCardBtn) {
      els.innerCardBtn.addEventListener("click", openInvitation);
    }
    if (els.waxSealBtn) {
      els.waxSealBtn.addEventListener("click", openInvitation);
    }
    if (els.btnCopyAddress) {
      els.btnCopyAddress.addEventListener("click", handleCopyAddress);
    }
    if (els.btnCopyMapsUrl) {
      els.btnCopyMapsUrl.addEventListener("click", handleCopyMapsUrl);
    }
    if (els.btnReplayCover) {
      els.btnReplayCover.addEventListener("click", replayEnvelope);
    }
  }

  function init() {
    if (els.mainCard && document.body.classList.contains("is-cover-locked")) {
      els.mainCard.inert = true;
    }
    applyGuestPersonalization();
    applyEventConfig();
    setupAvatarImage();
    setupBackgroundMusic();
    startAmbientGlitterLoop();
    setupRsvpSection();
    setupWishMarquee();
    setupAlbumSection();
    setupScrollReveal();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
