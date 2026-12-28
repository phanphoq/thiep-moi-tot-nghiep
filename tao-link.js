/**
 * Logic cho trang quản trị tạo link cá nhân hóa (tao-link.html)
 */
(function () {
  "use strict";

  const STORAGE_KEY = "uth_grad_invite_history_v1";
  const LINKS_CLOUD_MIGRATED_KEY = "uth_grad_links_cloud_migrated_v1";
  const RSVP_STORAGE_KEY = "uth_grad_rsvp_v1";
  const WISHES_STORAGE_KEY = "uth_grad_wishes_v1";
  const INVITED_SEEN_STORAGE_KEY = "uth_grad_invited_seen_v1";
  const MAX_HISTORY_ITEMS = 200;

  const config = window.GRADUATION_CONFIG || {};
  const RSVP_ENDPOINT = config.rsvpEndpoint || "";
  const RSVP_SHEET_URL =
    config.rsvpSheetUrl ||
    "https://docs.google.com/spreadsheets/d/1c1-VZ2_mDyQ5DJdwE3Jc_jJTHLL2lBANtufkiAW5Q7M/edit";

  const els = {
    linkForm: document.getElementById("link-form"),
    salutationSelect: document.getElementById("salutation-select"),
    guestNameInput: document.getElementById("guest-name-input"),
    nameError: document.getElementById("name-error"),
    livePreviewText: document.getElementById("live-preview-text"),
    resultPanel: document.getElementById("result-panel"),
    generatedUrlInput: document.getElementById("generated-url-input"),
    btnCopyAgain: document.getElementById("btn-copy-again"),
    btnOpenPreview: document.getElementById("btn-open-preview"),
    btnCopyZaloMsg: document.getElementById("btn-copy-zalo-msg"),
    marqueeCount: document.getElementById("marquee-count"),
    btnRefreshMarquee: document.getElementById("btn-refresh-marquee"),
    btnClearAllTest: document.getElementById("btn-clear-all-test"),
    marqueeTableWrap: document.getElementById("marquee-table-wrap"),
    marqueeTbody: document.getElementById("marquee-tbody"),
    marqueeEmpty: document.getElementById("marquee-empty"),
    syncStatusBadge: document.getElementById("sync-status-badge"),
    btnSyncHistory: document.getElementById("btn-sync-history"),
    historyCount: document.getElementById("history-count"),
    historySearch: document.getElementById("history-search"),
    btnClearHistory: document.getElementById("btn-clear-history"),
    historyTableWrap: document.getElementById("history-table-wrap"),
    historyTbody: document.getElementById("history-tbody"),
    historyEmpty: document.getElementById("history-empty"),
    toast: document.getElementById("toast"),
  };

  let historyItems = [];
  let serverWishes = [];
  let lastGenerated = null;
  let toastTimer = null;
  let clearConfirmArmed = false;
  let clearConfirmTimer = null;
  let clearAllTestArmed = false;
  let clearAllTestTimer = null;
  let cloudSyncInFlight = false;

  /**
   * Hiển thị thông báo ngắn dạng toast
   */
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2600);
  }

  /**
   * Tạo URL gốc trỏ tới index.html từ domain + pathname hiện tại
   */
  function getInviteBaseUrl() {
    const origin = window.location.origin;
    const pathname = window.location.pathname || "/";
    if (origin && origin !== "null") {
      const baseDir = pathname.endsWith("/")
        ? pathname
        : pathname.replace(/[^/]*$/, "");
      return `${origin}${baseDir}index.html`;
    }
    // Fallback khi mở trực tiếp bằng giao thức file:// trên máy cá nhân
    const cleanHref = window.location.href.split("?")[0].split("#")[0];
    return `${cleanHref.replace(/[^/]*$/, "")}index.html`;
  }

  /**
   * Ghép link thiệp mời chuẩn đã encodeURIComponent
   */
  function buildInviteUrl(xung, ten) {
    const base = getInviteBaseUrl();
    return `${base}?xung=${encodeURIComponent(xung)}&ten=${encodeURIComponent(ten)}`;
  }

  /**
   * Sao chép chuỗi vào clipboard (tương thích Chrome, iOS Safari, Zalo & Messenger Webview)
   */
  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_err) {
        // Fallback xuống execCommand nếu Webview chặn navigator.clipboard
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);

    const selection = document.getSelection();
    const prevRange =
      selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_err) {
      copied = false;
    }

    document.body.removeChild(textarea);

    if (prevRange && selection) {
      selection.removeAllRanges();
      selection.addRange(prevRange);
    }

    return copied;
  }

  /**
   * Đọc & ghi lịch sử trong localStorage an toàn
   */
  function loadHistory() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS))
      );
    } catch (_err) {
      // Bỏ qua an toàn nếu trình duyệt ở chế độ riêng tư chặn localStorage
    }
  }

  function normalizePersonName(rawName) {
    return String(rawName || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getPersonKey(rawName) {
    return normalizePersonName(rawName).toLowerCase();
  }

  function readJsonStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function writeJsonStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Bỏ qua an toàn nếu trình duyệt chặn localStorage
    }
  }

  function isCloudEndpointReady() {
    return (
      Boolean(RSVP_ENDPOINT) &&
      !RSVP_ENDPOINT.includes("YOUR_GOOGLE_APPS_SCRIPT") &&
      !RSVP_ENDPOINT.includes("PASTE_YOUR")
    );
  }

  function setSyncStatus(text, stateClass) {
    if (!els.syncStatusBadge) return;
    els.syncStatusBadge.textContent = text;
    els.syncStatusBadge.classList.remove("is-synced", "is-error");
    if (stateClass) {
      els.syncStatusBadge.classList.add(stateClass);
    }
  }

  function normalizeCloudLinkItem(raw) {
    if (!raw) return null;
    const xung = normalizePersonName(raw.xung) || "Thân mời";
    const ten = normalizePersonName(raw.ten);
    if (!ten) return null;
    const rawUrl = String(raw.url || "").trim();
    const isLocalUrl =
      !rawUrl ||
      rawUrl.startsWith("file://") ||
      rawUrl.includes("127.0.0.1") ||
      rawUrl.includes("localhost");
    const runningOnLiveHost =
      window.location.origin &&
      window.location.origin !== "null" &&
      !window.location.origin.includes("127.0.0.1") &&
      !window.location.origin.includes("localhost");
    const finalUrl =
      isLocalUrl || runningOnLiveHost ? buildInviteUrl(xung, ten) : rawUrl;
    return {
      id:
        String(raw.id || "").trim() ||
        `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      xung,
      ten,
      url: finalUrl,
      createdAt: raw.createdAt || new Date().toISOString(),
    };
  }

  async function postCloudLinkAction(payload) {
    if (!isCloudEndpointReady()) return null;
    try {
      const res = await fetch(RSVP_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (_err) {
      return null;
    }
  }

  function applyCloudLinksList(rawLinks) {
    const normalized = [];
    const seenKeys = new Set();
    (Array.isArray(rawLinks) ? rawLinks : []).forEach((item) => {
      const clean = normalizeCloudLinkItem(item);
      if (!clean) return;
      const key = `${clean.xung.toLowerCase()}::${clean.ten.toLowerCase()}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      normalized.push(clean);
    });
    historyItems = normalized.slice(0, MAX_HISTORY_ITEMS);
    saveHistory(historyItems);
    renderHistory();
    renderMarqueeManager();
  }

  /**
   * Đồng bộ lịch sử tạo link 2 chiều với Google Sheets để dùng chung trên tất cả trình duyệt
   */
  async function syncLinksWithCloud(showFeedback) {
    if (!isCloudEndpointReady()) {
      setSyncStatus("Lưu cục bộ", "");
      return;
    }
    if (cloudSyncInFlight) return;
    cloudSyncInFlight = true;
    setSyncStatus("Đang đồng bộ...", "");
    if (els.btnSyncHistory) els.btnSyncHistory.disabled = true;

    try {
      const sep = RSVP_ENDPOINT.includes("?") ? "&" : "?";
      const res = await fetch(`${RSVP_ENDPOINT}${sep}action=links`, {
        method: "GET",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.links)) {
        throw new Error("API chưa hỗ trợ action=links");
      }

      const alreadyMigrated =
        window.localStorage.getItem(LINKS_CLOUD_MIGRATED_KEY) === "1";

      // Lần đầu nâng cấp: tự đẩy các link đã tạo sẵn trên trình duyệt này lên Google Sheets
      if (!alreadyMigrated && historyItems.length > 0) {
        const cloudKeys = new Set(
          data.links.map(
            (item) =>
              `${normalizePersonName(item.xung).toLowerCase()}::${normalizePersonName(item.ten).toLowerCase()}`
          )
        );
        const missingLocal = historyItems.filter(
          (item) =>
            !cloudKeys.has(
              `${normalizePersonName(item.xung).toLowerCase()}::${normalizePersonName(item.ten).toLowerCase()}`
            )
        );
        if (missingLocal.length > 0) {
          const uploadRes = await postCloudLinkAction({
            action: "syncLinks",
            links: missingLocal.map((item) => ({
              id: item.id,
              xung: item.xung,
              ten: item.ten,
              url: item.url,
              createdAt: item.createdAt,
            })),
          });
          if (uploadRes && Array.isArray(uploadRes.links)) {
            applyCloudLinksList(uploadRes.links);
            try {
              window.localStorage.setItem(LINKS_CLOUD_MIGRATED_KEY, "1");
            } catch (_err) {}
            setSyncStatus("Đã đồng bộ mọi trình duyệt ✓", "is-synced");
            if (showFeedback) {
              showToast("Đã đồng bộ tất cả link lên đám mây!");
            }
            return;
          }
        }
      }

      applyCloudLinksList(data.links);
      try {
        window.localStorage.setItem(LINKS_CLOUD_MIGRATED_KEY, "1");
      } catch (_err) {}
      setSyncStatus("Đã đồng bộ mọi trình duyệt ✓", "is-synced");
      if (showFeedback) {
        showToast(`Đã đồng bộ ${historyItems.length} link từ đám mây!`);
      }
    } catch (_err) {
      setSyncStatus("Chưa kết nối đám mây", "is-error");
      if (showFeedback) {
        showToast("Không đồng bộ được lúc này, đang dùng bản lưu trên trình duyệt.");
      }
    } finally {
      cloudSyncInFlight = false;
      if (els.btnSyncHistory) els.btnSyncHistory.disabled = false;
    }
  }

  /**
   * Xóa 1 khách mời khỏi toàn bộ dữ liệu lưu cục bộ trên trình duyệt
   * (lịch sử tạo link, danh sách đã xem, RSVP cục bộ, cache lời chúc)
   */
  function removePersonFromAllLocalStorage(rawName) {
    const targetKey = getPersonKey(rawName);
    if (!targetKey) return;

    // 1) Lịch sử tạo link
    historyItems = historyItems.filter(
      (entry) => getPersonKey(entry && entry.ten) !== targetKey
    );
    saveHistory(historyItems);

    // 2) Danh sách khách đã mở link ?ten=...
    const seen = readJsonStorage(INVITED_SEEN_STORAGE_KEY, []);
    if (Array.isArray(seen)) {
      writeJsonStorage(
        INVITED_SEEN_STORAGE_KEY,
        seen.filter((name) => getPersonKey(name) !== targetKey)
      );
    }

    // 3) Cache lời chúc
    const wishes = readJsonStorage(WISHES_STORAGE_KEY, []);
    if (Array.isArray(wishes)) {
      writeJsonStorage(
        WISHES_STORAGE_KEY,
        wishes.filter((item) => getPersonKey(item && item.name) !== targetKey)
      );
    }

    // 4) RSVP đã xác nhận lưu cục bộ
    const rsvpStore = readJsonStorage(RSVP_STORAGE_KEY, {});
    if (rsvpStore && typeof rsvpStore === "object" && !Array.isArray(rsvpStore)) {
      const nextStore = {};
      Object.keys(rsvpStore).forEach((storageKey) => {
        const rec = rsvpStore[storageKey];
        if (!rec || getPersonKey(rec.name) !== targetKey) {
          nextStore[storageKey] = rec;
        }
      });
      writeJsonStorage(RSVP_STORAGE_KEY, nextStore);
    }
  }

  function collectMarqueeManagerItems() {
    const map = new Map();

    function upsert(rawName, rawWish, sourceTag) {
      const name = normalizePersonName(rawName);
      if (!name) return;
      const key = getPersonKey(name);
      const wish = normalizePersonName(rawWish);
      let entry = map.get(key);
      if (!entry) {
        entry = {
          key,
          name,
          wish: "",
          inLocal: false,
          inSheet: false,
        };
        map.set(key, entry);
      }
      entry.name = name;
      if (wish) entry.wish = wish;
      if (sourceTag === "sheet") entry.inSheet = true;
      if (sourceTag === "local") entry.inLocal = true;
    }

    historyItems.forEach((item) => {
      if (item && item.ten) upsert(item.ten, "", "local");
    });

    const seen = readJsonStorage(INVITED_SEEN_STORAGE_KEY, []);
    if (Array.isArray(seen)) {
      seen.forEach((name) => upsert(name, "", "local"));
    }

    const rsvpStore = readJsonStorage(RSVP_STORAGE_KEY, {});
    if (rsvpStore && typeof rsvpStore === "object" && !Array.isArray(rsvpStore)) {
      Object.keys(rsvpStore).forEach((k) => {
        const rec = rsvpStore[k];
        if (rec && rec.name) upsert(rec.name, rec.wish || "", "local");
      });
    }

    const cachedWishes = readJsonStorage(WISHES_STORAGE_KEY, []);
    if (Array.isArray(cachedWishes)) {
      cachedWishes.forEach((item) => {
        if (item && item.name) upsert(item.name, item.wish || "", "local");
      });
    }

    serverWishes.forEach((item) => {
      if (item && item.name) upsert(item.name, item.wish || "", "sheet");
    });

    return Array.from(map.values());
  }

  function renderMarqueeManager() {
    if (!els.marqueeTbody || !els.marqueeTableWrap || !els.marqueeEmpty) return;

    const items = collectMarqueeManagerItems();
    const hasLocalItems = items.some((item) => item.inLocal);

    if (els.marqueeCount) {
      els.marqueeCount.textContent = `${items.length} mục`;
    }
    if (els.btnClearAllTest) {
      els.btnClearAllTest.disabled = !hasLocalItems;
    }

    els.marqueeTbody.textContent = "";

    if (items.length === 0) {
      els.marqueeTableWrap.hidden = true;
      els.marqueeEmpty.hidden = false;
      return;
    }

    els.marqueeTableWrap.hidden = false;
    els.marqueeEmpty.hidden = true;

    const frag = document.createDocumentFragment();
    items.forEach((item) => {
      const tr = document.createElement("tr");

      // Cột 1: Tên hiển thị
      const tdName = document.createElement("td");
      tdName.className = "history-guest-cell";
      tdName.textContent = item.name;

      // Cột 2: Lời chúc
      const tdWish = document.createElement("td");
      tdWish.className = "marquee-wish-cell";
      if (item.wish) {
        tdWish.textContent = item.wish;
      } else {
        const muted = document.createElement("span");
        muted.className = "marquee-wish-empty";
        muted.textContent = "Chỉ chạy tên khách mời";
        tdWish.appendChild(muted);
      }

      // Cột 3: Nguồn
      const tdSource = document.createElement("td");
      if (item.inSheet) {
        const sheetPill = document.createElement("span");
        sheetPill.className = "source-pill source-pill-sheet";
        sheetPill.textContent = "Google Sheets";
        tdSource.appendChild(sheetPill);
      }
      if (item.inLocal) {
        if (item.inSheet) tdSource.appendChild(document.createTextNode(" "));
        const localPill = document.createElement("span");
        localPill.className = "source-pill source-pill-local";
        localPill.textContent = "Trình duyệt";
        tdSource.appendChild(localPill);
      }

      // Cột 4: Thao tác
      const tdActions = document.createElement("td");
      const wrap = document.createElement("div");
      wrap.className = "history-row-actions";

      if (item.inLocal) {
        const delBtn = createActionButton(
          "Xóa",
          "btn-mini btn-mini-delete",
          () => {
            removePersonFromAllLocalStorage(item.name);
            renderHistory();
            renderMarqueeManager();
            postCloudLinkAction({
              action: "deleteLink",
              ten: item.name,
            });
            showToast(
              item.inSheet
                ? `Đã xóa ${item.name} khỏi danh sách link (dòng RSVP vẫn còn trên Google Sheets).`
                : `Đã xóa ${item.name} khỏi tất cả trình duyệt & dải chữ chạy!`
            );
          }
        );
        wrap.appendChild(delBtn);
      }

      if (item.inSheet) {
        const sheetLink = document.createElement("a");
        sheetLink.className = "btn-mini";
        sheetLink.href = RSVP_SHEET_URL;
        sheetLink.target = "_blank";
        sheetLink.rel = "noopener noreferrer";
        sheetLink.textContent = "Xóa ở Sheets";
        wrap.appendChild(sheetLink);
      }

      tdActions.appendChild(wrap);
      tr.appendChild(tdName);
      tr.appendChild(tdWish);
      tr.appendChild(tdSource);
      tr.appendChild(tdActions);
      frag.appendChild(tr);
    });

    els.marqueeTbody.appendChild(frag);
  }

  async function refreshServerWishes(showFeedback) {
    if (!RSVP_ENDPOINT || RSVP_ENDPOINT.includes("YOUR_GOOGLE_APPS_SCRIPT")) {
      renderMarqueeManager();
      return;
    }

    if (els.btnRefreshMarquee) {
      els.btnRefreshMarquee.disabled = true;
      els.btnRefreshMarquee.textContent = "Đang đồng bộ...";
    }

    try {
      const sep = RSVP_ENDPOINT.includes("?") ? "&" : "?";
      const res = await fetch(`${RSVP_ENDPOINT}${sep}action=wishes`, {
        method: "GET",
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data && data.wishes)
            ? data.wishes
            : [];
        serverWishes = list;

        // Dọn cache lời chúc cũ trên trình duyệt nếu đã bị xóa khỏi Google Sheets
        const serverKeys = new Set(
          list.map((w) => getPersonKey(w && w.name)).filter(Boolean)
        );
        const rsvpStore = readJsonStorage(RSVP_STORAGE_KEY, {});
        const localRsvpKeys = new Set();
        if (rsvpStore && typeof rsvpStore === "object" && !Array.isArray(rsvpStore)) {
          Object.keys(rsvpStore).forEach((k) => {
            const rec = rsvpStore[k];
            if (rec && rec.name) localRsvpKeys.add(getPersonKey(rec.name));
          });
        }
        const cachedWishes = readJsonStorage(WISHES_STORAGE_KEY, []);
        if (Array.isArray(cachedWishes)) {
          const cleaned = cachedWishes.filter((w) => {
            const k = getPersonKey(w && w.name);
            return k && (serverKeys.has(k) || localRsvpKeys.has(k));
          });
          writeJsonStorage(WISHES_STORAGE_KEY, cleaned);
        }

        if (showFeedback) {
          showToast("Đã làm mới danh sách từ Google Sheets & trình duyệt!");
        }
      }
    } catch (_err) {
      if (showFeedback) {
        showToast("Không tải được từ Google Sheets, đang hiện dữ liệu trên trình duyệt.");
      }
    } finally {
      if (els.btnRefreshMarquee) {
        els.btnRefreshMarquee.disabled = false;
        els.btnRefreshMarquee.textContent = "Làm mới danh sách";
      }
      renderMarqueeManager();
    }
  }

  function resetClearAllTestButton() {
    clearAllTestArmed = false;
    window.clearTimeout(clearAllTestTimer);
    if (els.btnClearAllTest) {
      els.btnClearAllTest.textContent = "Xóa sạch dữ liệu test (trình duyệt)";
    }
  }

  function handleClearAllTest() {
    if (!clearAllTestArmed) {
      clearAllTestArmed = true;
      if (els.btnClearAllTest) {
        els.btnClearAllTest.textContent = "Bấm lại để xác nhận xóa sạch";
      }
      clearAllTestTimer = window.setTimeout(resetClearAllTestButton, 4000);
      return;
    }

    historyItems = [];
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(RSVP_STORAGE_KEY);
      window.localStorage.removeItem(WISHES_STORAGE_KEY);
      window.localStorage.removeItem(INVITED_SEEN_STORAGE_KEY);
      window.localStorage.setItem(LINKS_CLOUD_MIGRATED_KEY, "1");
    } catch (_err) {
      // Bỏ qua nếu bị chặn localStorage
    }
    resetClearAllTestButton();
    resetClearConfirmButton();
    renderHistory();
    renderMarqueeManager();
    postCloudLinkAction({ action: "clearLinks" }).then((res) => {
      if (res && res.status === "ok") {
        setSyncStatus("Đã đồng bộ mọi trình duyệt ✓", "is-synced");
      }
    });
    showToast("Đã xóa sạch toàn bộ dữ liệu test & đồng bộ trên mọi trình duyệt!");
  }

  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return (
      `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ` +
      `${pad(date.getHours())}:${pad(date.getMinutes())}`
    );
  }

  /**
   * Cập nhật dòng xem trước "[xung]: [ten]" theo input hiện tại
   */
  function updateLivePreview() {
    if (!els.livePreviewText) return;
    const xung = els.salutationSelect ? els.salutationSelect.value : "Thân mời";
    const rawTen = els.guestNameInput
      ? els.guestNameInput.value.replace(/\s+/g, " ").trim()
      : "";
    const ten = rawTen || "Bạn";
    els.livePreviewText.textContent = `${xung}: ${ten}`;
  }

  function clearValidationError() {
    if (els.guestNameInput) {
      els.guestNameInput.classList.remove("is-invalid");
    }
    if (els.nameError) {
      els.nameError.hidden = true;
    }
  }

  function showValidationError() {
    if (els.guestNameInput) {
      els.guestNameInput.classList.add("is-invalid");
      els.guestNameInput.focus();
    }
    if (els.nameError) {
      els.nameError.hidden = false;
    }
  }

  /**
   * Tạo nút hành động nhỏ trong bảng lịch sử
   */
  function createActionButton(label, className, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = className;
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  /**
   * Render danh sách lịch sử (tạo DOM bằng textContent để an toàn tuyệt đối XSS)
   */
  function renderHistory() {
    if (!els.historyTbody || !els.historyTableWrap || !els.historyEmpty) return;

    const keyword = (els.historySearch ? els.historySearch.value : "")
      .trim()
      .toLowerCase();

    const filtered = keyword
      ? historyItems.filter(
          (item) =>
            item.ten.toLowerCase().includes(keyword) ||
            item.xung.toLowerCase().includes(keyword)
        )
      : historyItems;

    if (els.historyCount) {
      els.historyCount.textContent = `${historyItems.length} khách`;
    }

    if (els.btnClearHistory) {
      els.btnClearHistory.disabled = historyItems.length === 0;
    }

    els.historyTbody.textContent = "";

    if (filtered.length === 0) {
      els.historyTableWrap.hidden = true;
      els.historyEmpty.hidden = false;
      els.historyEmpty.textContent =
        historyItems.length === 0
          ? "Chưa có đường link nào được tạo trên trình duyệt này. Hãy nhập tên khách mời ở trên để bắt đầu!"
          : "Không tìm thấy khách mời phù hợp với từ khóa tìm kiếm.";
      return;
    }

    els.historyTableWrap.hidden = false;
    els.historyEmpty.hidden = true;

    const fragment = document.createDocumentFragment();

    filtered.forEach((item) => {
      const tr = document.createElement("tr");

      // Cột 1: Khách mời
      const tdGuest = document.createElement("td");
      tdGuest.className = "history-guest-cell";
      const tag = document.createElement("span");
      tag.className = "history-salutation-tag";
      tag.textContent = item.xung;
      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.ten;
      tdGuest.appendChild(tag);
      tdGuest.appendChild(nameSpan);

      // Cột 2: Link preview
      const tdUrl = document.createElement("td");
      const urlSpan = document.createElement("span");
      urlSpan.className = "history-url-preview";
      urlSpan.textContent = item.url;
      urlSpan.title = item.url;
      tdUrl.appendChild(urlSpan);

      // Cột 3: Thời gian
      const tdTime = document.createElement("td");
      tdTime.className = "history-time";
      tdTime.textContent = formatTimestamp(item.createdAt);

      // Cột 4: Thao tác
      const tdActions = document.createElement("td");
      const actionWrap = document.createElement("div");
      actionWrap.className = "history-row-actions";

      const copyBtn = createActionButton("Copy", "btn-mini", async () => {
        lastGenerated = { xung: item.xung, ten: item.ten, url: item.url };
        if (els.resultPanel && els.generatedUrlInput && els.btnOpenPreview) {
          els.resultPanel.hidden = false;
          els.generatedUrlInput.value = item.url;
          els.btnOpenPreview.href = item.url;
        }
        const ok = await copyToClipboard(item.url);
        if (ok) {
          showToast(`Đã copy link của ${item.ten}!`);
        } else {
          if (els.generatedUrlInput) {
            els.generatedUrlInput.select();
          }
          showToast("Hãy nhấn giữ ô link ở trên để sao chép.");
        }
      });

      const openLink = document.createElement("a");
      openLink.className = "btn-mini";
      openLink.href = item.url;
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      openLink.textContent = "Mở";

      const deleteBtn = createActionButton(
        "Xóa",
        "btn-mini btn-mini-delete",
        () => {
          removePersonFromAllLocalStorage(item.ten);
          renderHistory();
          renderMarqueeManager();
          setSyncStatus("Đang đồng bộ...", "");
          postCloudLinkAction({
            action: "deleteLink",
            id: item.id,
            ten: item.ten,
          }).then((res) => {
            if (res && res.status === "ok") {
              setSyncStatus("Đã đồng bộ mọi trình duyệt ✓", "is-synced");
            }
          });
          showToast(`Đã xóa ${item.ten} trên tất cả trình duyệt.`);
        }
      );

      actionWrap.appendChild(copyBtn);
      actionWrap.appendChild(openLink);
      actionWrap.appendChild(deleteBtn);
      tdActions.appendChild(actionWrap);

      tr.appendChild(tdGuest);
      tr.appendChild(tdUrl);
      tr.appendChild(tdTime);
      tr.appendChild(tdActions);
      fragment.appendChild(tr);
    });

    els.historyTbody.appendChild(fragment);
  }

  /**
   * Thêm hoặc cập nhật bản ghi lịch sử (tránh trùng lặp cùng khách)
   */
  function addHistoryRecord(xung, ten, url) {
    const normalizedKey = `${xung.toLowerCase()}::${ten.toLowerCase()}`;
    historyItems = historyItems.filter(
      (item) =>
        `${item.xung.toLowerCase()}::${item.ten.toLowerCase()}` !==
        normalizedKey
    );

    const newRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      xung,
      ten,
      url,
      createdAt: new Date().toISOString(),
    };
    historyItems.unshift(newRecord);

    if (historyItems.length > MAX_HISTORY_ITEMS) {
      historyItems = historyItems.slice(0, MAX_HISTORY_ITEMS);
    }

    saveHistory(historyItems);
    renderHistory();
    renderMarqueeManager();

    if (isCloudEndpointReady()) {
      setSyncStatus("Đang đồng bộ...", "");
      postCloudLinkAction({
        action: "saveLink",
        id: newRecord.id,
        xung: newRecord.xung,
        ten: newRecord.ten,
        url: newRecord.url,
        createdAt: newRecord.createdAt,
      }).then((res) => {
        if (res && res.status === "ok") {
          try {
            window.localStorage.setItem(LINKS_CLOUD_MIGRATED_KEY, "1");
          } catch (_err) {}
          setSyncStatus("Đã đồng bộ mọi trình duyệt ✓", "is-synced");
        } else {
          setSyncStatus("Lưu cục bộ (chưa đồng bộ)", "is-error");
        }
      });
    }
  }

  /**
   * Xử lý submit "Tạo link & Copy"
   */
  async function handleGenerateSubmit(event) {
    event.preventDefault();

    const xung = els.salutationSelect ? els.salutationSelect.value : "Thân mời";
    const ten = els.guestNameInput
      ? els.guestNameInput.value.replace(/\s+/g, " ").trim()
      : "";

    if (!ten) {
      showValidationError();
      return;
    }

    clearValidationError();

    const url = buildInviteUrl(xung, ten);

    if (els.resultPanel) els.resultPanel.hidden = false;
    if (els.generatedUrlInput) els.generatedUrlInput.value = url;
    if (els.btnOpenPreview) els.btnOpenPreview.href = url;
    lastGenerated = { xung, ten, url };

    addHistoryRecord(xung, ten, url);

    const copied = await copyToClipboard(url);
    if (copied) {
      showToast(`Đã tạo & copy link cho "${xung}: ${ten}"!`);
    } else {
      if (els.generatedUrlInput) {
        els.generatedUrlInput.focus();
        els.generatedUrlInput.select();
      }
      showToast("Đã tạo link! Nhấn giữ vào ô link để sao chép.");
    }
  }

  async function handleCopyAgain() {
    if (!els.generatedUrlInput || !els.generatedUrlInput.value) return;
    const ok = await copyToClipboard(els.generatedUrlInput.value);
    if (ok) {
      showToast("Đã sao chép lại đường link!");
    } else {
      els.generatedUrlInput.focus();
      els.generatedUrlInput.select();
      showToast("Hãy nhấn giữ ô link để sao chép.");
    }
  }

  async function handleCopyZaloMessage() {
    if (!lastGenerated || !lastGenerated.url) return;
    const { xung, ten, url } = lastGenerated;
    const message =
      `${xung} ${ten} đến chung vui trong Lễ Tốt Nghiệp của Phong tại ĐH Giao thông Vận tải TP.HCM (UTH) nhé! ` +
      `Xem thời gian & địa điểm chi tiết tại đây: ${url}`;
    const ok = await copyToClipboard(message);
    if (ok) {
      showToast(`Đã copy tin nhắn mời kèm link cho ${ten}!`);
    } else {
      showToast("Không tự động sao chép được, hãy copy link trực tiếp.");
    }
  }

  function resetClearConfirmButton() {
    clearConfirmArmed = false;
    window.clearTimeout(clearConfirmTimer);
    if (els.btnClearHistory) {
      els.btnClearHistory.textContent = "Xóa lịch sử";
    }
  }

  function handleClearHistory() {
    if (historyItems.length === 0) return;

    if (!clearConfirmArmed) {
      clearConfirmArmed = true;
      if (els.btnClearHistory) {
        els.btnClearHistory.textContent = "Bấm lại để xác nhận xóa";
      }
      clearConfirmTimer = window.setTimeout(resetClearConfirmButton, 4000);
      return;
    }

    const removedNames = historyItems.map((item) => item.ten);
    historyItems = [];
    saveHistory(historyItems);
    removedNames.forEach((name) => removePersonFromAllLocalStorage(name));
    resetClearConfirmButton();
    renderHistory();
    renderMarqueeManager();
    setSyncStatus("Đang đồng bộ...", "");
    postCloudLinkAction({ action: "clearLinks" }).then((res) => {
      if (res && res.status === "ok") {
        setSyncStatus("Đã đồng bộ mọi trình duyệt ✓", "is-synced");
      }
    });
    showToast("Đã xóa toàn bộ lịch sử tạo link trên tất cả trình duyệt.");
  }

  function bindEvents() {
    if (els.salutationSelect) {
      els.salutationSelect.addEventListener("change", updateLivePreview);
    }
    if (els.guestNameInput) {
      els.guestNameInput.addEventListener("input", () => {
        clearValidationError();
        updateLivePreview();
      });
    }
    if (els.linkForm) {
      els.linkForm.addEventListener("submit", handleGenerateSubmit);
    }
    if (els.btnCopyAgain) {
      els.btnCopyAgain.addEventListener("click", handleCopyAgain);
    }
    if (els.btnCopyZaloMsg) {
      els.btnCopyZaloMsg.addEventListener("click", handleCopyZaloMessage);
    }
    if (els.generatedUrlInput) {
      els.generatedUrlInput.addEventListener("click", () => {
        els.generatedUrlInput.select();
      });
    }
    if (els.historySearch) {
      els.historySearch.addEventListener("input", renderHistory);
    }
    if (els.btnClearHistory) {
      els.btnClearHistory.addEventListener("click", handleClearHistory);
    }
    if (els.btnSyncHistory) {
      els.btnSyncHistory.addEventListener("click", () => {
        syncLinksWithCloud(true);
        refreshServerWishes(false);
      });
    }
    if (els.btnRefreshMarquee) {
      els.btnRefreshMarquee.addEventListener("click", () => {
        syncLinksWithCloud(false);
        refreshServerWishes(true);
      });
    }
    if (els.btnClearAllTest) {
      els.btnClearAllTest.addEventListener("click", handleClearAllTest);
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        syncLinksWithCloud(false);
        refreshServerWishes(false);
      }
    });
  }

  function init() {
    historyItems = loadHistory();
    updateLivePreview();
    renderHistory();
    renderMarqueeManager();
    bindEvents();
    syncLinksWithCloud(false);
    refreshServerWishes(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
