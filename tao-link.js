/**
 * Logic cho trang quản trị tạo link cá nhân hóa (tao-link.html)
 */
(function () {
  "use strict";

  const STORAGE_KEY = "uth_grad_invite_history_v1";
  const MAX_HISTORY_ITEMS = 200;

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
    historyCount: document.getElementById("history-count"),
    historySearch: document.getElementById("history-search"),
    btnClearHistory: document.getElementById("btn-clear-history"),
    historyTableWrap: document.getElementById("history-table-wrap"),
    historyTbody: document.getElementById("history-tbody"),
    historyEmpty: document.getElementById("history-empty"),
    toast: document.getElementById("toast"),
  };

  let historyItems = [];
  let lastGenerated = null;
  let toastTimer = null;
  let clearConfirmArmed = false;
  let clearConfirmTimer = null;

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
          historyItems = historyItems.filter((entry) => entry.id !== item.id);
          saveHistory(historyItems);
          renderHistory();
          showToast(`Đã xóa link của ${item.ten}.`);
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

    historyItems.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      xung,
      ten,
      url,
      createdAt: new Date().toISOString(),
    });

    if (historyItems.length > MAX_HISTORY_ITEMS) {
      historyItems = historyItems.slice(0, MAX_HISTORY_ITEMS);
    }

    saveHistory(historyItems);
    renderHistory();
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

    historyItems = [];
    saveHistory(historyItems);
    resetClearConfirmButton();
    renderHistory();
    showToast("Đã xóa toàn bộ lịch sử tạo link.");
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
  }

  function init() {
    historyItems = loadHistory();
    updateLivePreview();
    renderHistory();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
