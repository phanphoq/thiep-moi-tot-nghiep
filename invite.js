/**
 * Logic cho trang thiệp mời khách (index.html)
 */
(function () {
  "use strict";

  // >>> DÁN LINK GOOGLE APPS SCRIPT WEB APP CỦA BẠN VÀO ĐÂY <<<
  const RSVP_ENDPOINT =
    "https://script.google.com/macros/s/YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_ID/exec";

  // >>> DÁN LINK ALBUM GOOGLE PHOTOS / GOOGLE DRIVE SAU BUỔI LỄ <<<
  const PHOTO_ALBUM_URL = "";
  const ALBUM_HIGHLIGHT_IMAGES = [
    "highlight-1.jpg",
    "highlight-2.jpg",
    "highlight-3.jpg",
    "highlight-4.jpg",
  ];

  const RSVP_STORAGE_KEY = "uth_grad_rsvp_v1";
  const DECLINE_STATUS = "Tiếc quá, mình bận";
  const DEFAULT_MUSIC_VOLUME = 0.45;

  const SAMPLE_WISHES = [
    {
      name: "Minh Anh",
      time: "15/05/2027",
      wish: "Chúc mừng Phong chính thức tốt nghiệp UTH! Chúc bạn luôn giữ vững đam mê công nghệ và gặt hái thật nhiều thành công trên chặng đường sắp tới.",
    },
    {
      name: "Tuấn Kiệt",
      time: "14/05/2027",
      wish: "4 năm đại học trôi qua nhanh quá. Hôm lễ nhớ giữ chỗ chụp chung vài tấm hình kỷ niệm thật chất nha!",
    },
    {
      name: "Gia đình anh Hải",
      time: "13/05/2027",
      wish: "Chúc mừng tân cử nhân Phan Thế Phong! Mong em luôn mạnh khỏe, bản lĩnh và thật nhiều may mắn trong sự nghiệp.",
    },
  ];

  const config = window.GRADUATION_CONFIG || {};

  const els = {
    bgMusic: document.getElementById("bg-music"),
    musicToggleBtn: document.getElementById("music-toggle-btn"),
    envelopeOverlay: document.getElementById("envelope-overlay"),
    waxSealBtn: document.getElementById("wax-seal-btn"),
    openInviteBtn: document.getElementById("open-invite-btn"),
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
    scheduleBlock: document.getElementById("schedule-block"),
    scheduleList: document.getElementById("schedule-list"),
    guestNote: document.getElementById("guest-note"),
    btnGoogleMaps: document.getElementById("btn-google-maps"),
    btnGoogleCalendar: document.getElementById("btn-google-calendar"),
    btnCallHost: document.getElementById("btn-call-host"),
    btnReplayCover: document.getElementById("btn-replay-cover"),
    rsvpForm: document.getElementById("rsvp-form"),
    rsvpName: document.getElementById("rsvp-name"),
    rsvpNameError: document.getElementById("rsvp-name-error"),
    rsvpGuestsWrap: document.getElementById("rsvp-guests-wrap"),
    rsvpGuests: document.getElementById("rsvp-guests"),
    rsvpWish: document.getElementById("rsvp-wish"),
    rsvpSubmitError: document.getElementById("rsvp-submit-error"),
    rsvpSubmitBtn: document.getElementById("rsvp-submit-btn"),
    rsvpConfirmedBox: document.getElementById("rsvp-confirmed-box"),
    rsvpThankText: document.getElementById("rsvp-thank-text"),
    rsvpSummaryList: document.getElementById("rsvp-summary-list"),
    rsvpEditBtn: document.getElementById("rsvp-edit-btn"),
    guestbookCount: document.getElementById("guestbook-count"),
    guestbookStatus: document.getElementById("guestbook-status"),
    guestbookList: document.getElementById("guestbook-list"),
    guestbookMoreBtn: document.getElementById("guestbook-more-btn"),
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
  let copyResetTimer = null;
  let musicManuallyMuted = false;
  let shimmerRafId = null;
  let shimmerCanvasEl = null;
  let currentWishes = [];
  let showAllWishes = false;
  const INITIAL_WISH_LIMIT = 4;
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
      const query = config.mapsQuery || config.locationDisplay || "UTH";
      els.btnGoogleMaps.href =
        "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(query);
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

  function startBackgroundMusic() {
    const audio = els.bgMusic;
    if (!audio) return;
    audio.volume = DEFAULT_MUSIC_VOLUME;

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            syncMusicButtonState(true);
          })
          .catch(() => {
            syncMusicButtonState(false);
          });
      } else {
        syncMusicButtonState(!audio.paused);
      }
    } catch (_err) {
      syncMusicButtonState(false);
    }
  }

  function setupBackgroundMusic() {
    const audio = els.bgMusic;
    const btn = els.musicToggleBtn;
    if (!audio || !btn) return;

    audio.volume = DEFAULT_MUSIC_VOLUME;

    audio.addEventListener("play", () => syncMusicButtonState(true));
    audio.addEventListener("pause", () => syncMusicButtonState(false));
    audio.addEventListener("error", () => syncMusicButtonState(false));

    btn.addEventListener("click", () => {
      if (!audio.paused) {
        musicManuallyMuted = true;
        audio.pause();
        return;
      }
      musicManuallyMuted = false;
      startBackgroundMusic();
    });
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

  function triggerOpeningHeroEffect() {
    const hero = document.querySelector(".story-hero");
    if (hero) {
      hero.classList.remove("is-opening-reveal");
      // Force reflow để có thể phát lại hiệu ứng khi xem lại phong bì
      void hero.offsetWidth;
      hero.classList.add("is-opening-reveal");
    }
    launchGoldenShimmer();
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

  /**
   * Hiệu ứng mở phong bì chuyển sang thiệp chính & tự phát nhạc nền
   */
  function openInvitation() {
    if (hasOpened) return;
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

    document.body.classList.remove("is-cover-locked");

    if (card) {
      card.inert = false;
      card.classList.add("is-revealed");
    }

    window.scrollTo({ top: 0, behavior: "auto" });

    revealVisibleBlocks();

    window.setTimeout(() => {
      if (overlay) {
        overlay.classList.add("is-opened");
        overlay.setAttribute("aria-hidden", "true");
      }
      triggerOpeningHeroEffect();
    }, 460);
  }

  /**
   * Đóng lại để xem lại phong bì từ đầu
   */
  function replayEnvelope() {
    hasOpened = false;
    stopGoldenShimmer();
    const hero = document.querySelector(".story-hero");
    if (hero) {
      hero.classList.remove("is-opening-reveal");
    }
    const overlay = els.envelopeOverlay;
    const card = els.mainCard;

    if (card) {
      card.classList.remove("is-revealed");
      card.inert = true;
    }
    if (overlay) {
      overlay.inert = false;
      overlay.removeAttribute("aria-hidden");
      overlay.classList.remove("is-opened", "is-opening");
    }
    document.body.classList.add("is-cover-locked");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  async function handleCopyAddress() {
    const addr = config.copyAddressText || config.locationDisplay || "";
    if (!addr || !els.copyAddressLabel) return;
    const ok = await copyText(addr);
    els.copyAddressLabel.textContent = ok ? "Đã sao chép địa chỉ ✓" : addr;
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      if (els.copyAddressLabel) {
        els.copyAddressLabel.textContent = "Sao chép địa chỉ đặt xe";
      }
    }, 2400);
  }

  /* ========================================================================
     2. RSVP & GÓC LƯU BÚT REALTIME
     ======================================================================== */

  function isPlaceholderEndpoint(url) {
    return (
      !url ||
      url.includes("YOUR_GOOGLE_APPS_SCRIPT") ||
      url.includes("PASTE_YOUR")
    );
  }

  function formatWishDate(rawTime) {
    if (!rawTime) return "";
    const str = String(rawTime).trim();
    if (/^\d{2}\/\d{2}\/\d{4}/.test(str) || str === "Vừa xong") {
      return str;
    }
    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime())) return str;
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${pad(parsed.getDate())}/${pad(parsed.getMonth() + 1)}/${parsed.getFullYear()} ` +
      `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`
    );
  }

  function renderGuestbook(wishes) {
    if (!els.guestbookList || !els.guestbookCount) return;

    const cleanWishes = (Array.isArray(wishes) ? wishes : []).filter(
      (item) => item && String(item.wish || "").trim().length > 0
    );

    els.guestbookCount.textContent = `${cleanWishes.length} lời chúc`;
    els.guestbookList.textContent = "";

    if (cleanWishes.length === 0) {
      if (els.guestbookMoreBtn) els.guestbookMoreBtn.hidden = true;
      if (els.guestbookStatus) {
        els.guestbookStatus.textContent =
          "Hãy là người đầu tiên gửi lời chúc tốt nghiệp cho Phong nhé!";
        els.guestbookStatus.hidden = false;
      }
      return;
    }

    if (els.guestbookStatus) {
      els.guestbookStatus.hidden = true;
    }

    const visibleWishes = showAllWishes
      ? cleanWishes
      : cleanWishes.slice(0, INITIAL_WISH_LIMIT);

    const fragment = document.createDocumentFragment();
    visibleWishes.forEach((item) => {
      const card = document.createElement("article");
      card.className = item.isNew ? "wish-card is-new" : "wish-card";

      const head = document.createElement("div");
      head.className = "wish-card-head";

      const author = document.createElement("span");
      author.className = "wish-author";
      author.textContent = String(item.name || "Khách mời").trim();

      const time = document.createElement("span");
      time.className = "wish-time";
      time.textContent = formatWishDate(item.time || item.submittedAt || "");

      const body = document.createElement("p");
      body.className = "wish-body";
      body.textContent = String(item.wish || "").trim();

      head.appendChild(author);
      head.appendChild(time);
      card.appendChild(head);
      card.appendChild(body);
      fragment.appendChild(card);
    });

    els.guestbookList.appendChild(fragment);

    if (els.guestbookMoreBtn) {
      const remaining = cleanWishes.length - visibleWishes.length;
      if (cleanWishes.length > INITIAL_WISH_LIMIT) {
        els.guestbookMoreBtn.hidden = false;
        els.guestbookMoreBtn.textContent = showAllWishes
          ? "Thu gọn lời chúc"
          : `Xem thêm ${remaining} lời chúc`;
      } else {
        els.guestbookMoreBtn.hidden = true;
      }
    }
  }

  async function fetchWithTimeout(url, options, timeoutMs) {
    const ms = timeoutMs || 10000;
    if (typeof AbortController !== "function") {
      return fetch(url, options);
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), ms);
    try {
      return await fetch(url, Object.assign({}, options, { signal: controller.signal }));
    } finally {
      window.clearTimeout(timer);
    }
  }

  function upsertOwnOptimisticWish(name, wish) {
    const trimmedWish = String(wish || "").trim();
    currentWishes = currentWishes.filter((item) => !item.isOwnWish);
    if (trimmedWish) {
      currentWishes.unshift({
        name,
        wish: trimmedWish,
        time: "Vừa xong",
        isNew: true,
        isOwnWish: true,
      });
    }
    renderGuestbook(currentWishes);
  }

  async function setupGuestbook() {
    if (!els.guestbookList) return;

    if (isPlaceholderEndpoint(RSVP_ENDPOINT)) {
      const baseWishes = SAMPLE_WISHES.slice();
      const saved = getSavedRsvpRecord();
      if (saved && saved.wish && String(saved.wish).trim()) {
        baseWishes.unshift({
          name: saved.name || currentGuestContext.ten,
          wish: String(saved.wish).trim(),
          time: saved.submittedAt || "Vừa xong",
          isNew: true,
          isOwnWish: true,
        });
      }
      currentWishes = baseWishes;
      renderGuestbook(currentWishes);
      return;
    }

    if (els.guestbookStatus) {
      els.guestbookStatus.textContent = "Đang tải lời chúc mới nhất...";
      els.guestbookStatus.hidden = false;
    }

    try {
      const response = await fetchWithTimeout(
        RSVP_ENDPOINT,
        { method: "GET" },
        10000
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data && data.wishes)
          ? data.wishes
          : [];
      currentWishes = list;
      renderGuestbook(currentWishes);
    } catch (_err) {
      currentWishes = [];
      renderGuestbook([]);
      if (els.guestbookStatus) {
        els.guestbookStatus.textContent =
          "Chưa tải được lời chúc từ máy chủ lúc này.";
        els.guestbookStatus.hidden = false;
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

  function syncGuestsVisibility() {
    if (!els.rsvpGuestsWrap || !els.rsvpGuests) return;
    const attending = isAttendingStatus(getSelectedRsvpStatus());
    els.rsvpGuestsWrap.hidden = !attending;
    els.rsvpGuests.disabled = !attending;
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
    if (attending && record.guests > 0) {
      fragment.appendChild(
        createSummaryRow("Số lượng", `${record.guests} người`)
      );
    }
    if (record.wish) {
      fragment.appendChild(createSummaryRow("Lời chúc", record.wish));
    }
    els.rsvpSummaryList.appendChild(fragment);

    els.rsvpForm.hidden = true;
    els.rsvpConfirmedBox.hidden = false;
  }

  function populateFormFromRecord(record) {
    if (!els.rsvpForm || !record) return;
    if (els.rsvpName) els.rsvpName.value = record.name || "";

    const radios = els.rsvpForm.querySelectorAll('input[name="rsvpStatus"]');
    radios.forEach((radio) => {
      radio.checked = radio.value === record.status;
    });

    if (els.rsvpGuests && record.guests >= 1 && record.guests <= 4) {
      els.rsvpGuests.value = String(record.guests);
    }
    if (els.rsvpWish) {
      els.rsvpWish.value = record.wish || "";
    }
    syncGuestsVisibility();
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

    const name = els.rsvpName.value.replace(/\s+/g, " ").trim();
    if (!name) {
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
    const guests = attending
      ? Number.parseInt(els.rsvpGuests ? els.rsvpGuests.value : "1", 10) || 1
      : 0;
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
      upsertOwnOptimisticWish(name, wish);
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

    const radios = els.rsvpForm.querySelectorAll('input[name="rsvpStatus"]');
    radios.forEach((radio) => {
      radio.addEventListener("change", syncGuestsVisibility);
    });

    if (els.rsvpName) {
      els.rsvpName.addEventListener("input", () => {
        els.rsvpName.classList.remove("is-invalid");
        if (els.rsvpNameError) els.rsvpNameError.hidden = true;
      });
    }

    els.rsvpForm.addEventListener("submit", handleRsvpSubmit);

    if (els.rsvpEditBtn) {
      els.rsvpEditBtn.addEventListener("click", () => {
        const saved = getSavedRsvpRecord();
        if (saved) populateFormFromRecord(saved);
        if (els.rsvpConfirmedBox) els.rsvpConfirmedBox.hidden = true;
        els.rsvpForm.hidden = false;
      });
    }

    syncGuestsVisibility();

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

  function revealVisibleBlocks() {
    const blocks = document.querySelectorAll(".reveal-block");
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    blocks.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.classList.add("is-visible");
      }
    });
  }

  function setupScrollReveal() {
    const blocks = document.querySelectorAll(".reveal-block");
    if (blocks.length === 0) return;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof window.IntersectionObserver !== "function") {
      blocks.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );

    blocks.forEach((el) => observer.observe(el));
    revealVisibleBlocks();
  }

  function bindEvents() {
    if (els.openInviteBtn) {
      els.openInviteBtn.addEventListener("click", openInvitation);
    }
    if (els.waxSealBtn) {
      els.waxSealBtn.addEventListener("click", openInvitation);
    }
    if (els.btnCopyAddress) {
      els.btnCopyAddress.addEventListener("click", handleCopyAddress);
    }
    if (els.btnReplayCover) {
      els.btnReplayCover.addEventListener("click", replayEnvelope);
    }
    if (els.guestbookMoreBtn) {
      els.guestbookMoreBtn.addEventListener("click", () => {
        showAllWishes = !showAllWishes;
        renderGuestbook(currentWishes);
      });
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
    setupRsvpSection();
    setupGuestbook();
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
