(function () {
  "use strict";

  const STORAGE_KEY = "gildongDiaries";
  const THEME_KEY = "gildongTheme";
  const FONT_SIZE_KEY = "gildongFontSize";

  const MIN_FONT_SIZE = 14;
  const MAX_FONT_SIZE = 22;
  const FONT_STEP = 2;

  // DOM 요소
  const darkModeToggle = document.getElementById("dark-mode-toggle");
  const fontDecreaseBtn = document.getElementById("font-decrease");
  const fontIncreaseBtn = document.getElementById("font-increase");
  const diaryForm = document.getElementById("diary-form");
  const diaryList = document.getElementById("diary-list");
  const diaryCount = document.getElementById("diary-count");
  const modal = document.getElementById("diary-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalDate = document.getElementById("modal-date");
  const modalBody = document.getElementById("modal-body");
  const modalClose = document.querySelector(".modal-close");
  const modalOverlay = document.querySelector(".modal-overlay");
  const modalDelete = document.getElementById("modal-delete");
  const navLinks = document.querySelectorAll(".nav-link[data-section]");
  const sections = document.querySelectorAll(".section");

  let currentDiaryId = null;

  // ── 다크모드 ──
  function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(savedTheme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const icon = darkModeToggle.querySelector(".toggle-icon");
    icon.textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem(THEME_KEY, theme);
  }

  darkModeToggle.addEventListener("click", function () {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // ── 폰트 크기 조절 ──
  function initFontSize() {
    const saved = parseInt(localStorage.getItem(FONT_SIZE_KEY), 10);
    if (saved && saved >= MIN_FONT_SIZE && saved <= MAX_FONT_SIZE) {
      document.documentElement.style.setProperty("--font-size-base", saved + "px");
    }
  }

  function changeFontSize(delta) {
    const current = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue("--font-size-base"),
      10
    );
    const next = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, current + delta));
    document.documentElement.style.setProperty("--font-size-base", next + "px");
    localStorage.setItem(FONT_SIZE_KEY, next);
  }

  fontDecreaseBtn.addEventListener("click", function () {
    changeFontSize(-FONT_STEP);
  });

  fontIncreaseBtn.addEventListener("click", function () {
    changeFontSize(FONT_STEP);
  });

  // ── 네비게이션 ──
  function showSection(sectionId) {
    sections.forEach(function (section) {
      section.classList.toggle("section-active", section.id === sectionId);
    });
    navLinks.forEach(function (link) {
      link.classList.toggle("active", link.dataset.section === sectionId);
    });
  }

  navLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      showSection(link.dataset.section);
    });
  });

  // ── localStorage 일기 관리 ──
  function getDiaries() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveDiaries(diaries) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(diaries));
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { year: "numeric", month: "long", day: "numeric", weekday: "short" };
    return date.toLocaleDateString("ko-KR", options);
  }

  function renderDiaryList() {
    const diaries = getDiaries().sort(function (a, b) {
      return new Date(b.date) - new Date(a.date);
    });

    diaryCount.textContent = diaries.length;

    if (diaries.length === 0) {
      diaryList.innerHTML = '<p class="empty-message">아직 작성된 일기가 없습니다.</p>';
      return;
    }

    diaryList.innerHTML = diaries
      .map(function (diary) {
        const preview = diary.content.length > 60
          ? diary.content.slice(0, 60) + "..."
          : diary.content;
        return (
          '<article class="diary-item" data-id="' + diary.id + '">' +
            '<h3 class="diary-item-title">' + escapeHtml(diary.title) + "</h3>" +
            '<p class="diary-item-date">' + formatDate(diary.date) + "</p>" +
            '<p class="diary-item-preview">' + escapeHtml(preview) + "</p>" +
          "</article>"
        );
      })
      .join("");

    diaryList.querySelectorAll(".diary-item").forEach(function (item) {
      item.addEventListener("click", function () {
        openModal(item.dataset.id);
      });
    });
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // ── 일기 저장 ──
  diaryForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const title = document.getElementById("diary-title").value.trim();
    const date = document.getElementById("diary-date").value;
    const content = document.getElementById("diary-content").value.trim();

    if (!title || !date || !content) return;

    const diaries = getDiaries();
    const newDiary = {
      id: Date.now().toString(),
      title: title,
      date: date,
      content: content,
      createdAt: new Date().toISOString(),
    };

    diaries.push(newDiary);
    saveDiaries(diaries);
    diaryForm.reset();
    setDefaultDate();
    renderDiaryList();
    showSection("list");
  });

  function setDefaultDate() {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("diary-date").value = today;
  }

  // ── 모달 ──
  function openModal(id) {
    const diary = getDiaries().find(function (d) {
      return d.id === id;
    });
    if (!diary) return;

    currentDiaryId = id;
    modalTitle.textContent = diary.title;
    modalDate.textContent = formatDate(diary.date);
    modalBody.textContent = diary.content;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    currentDiaryId = null;
  }

  modalClose.addEventListener("click", closeModal);
  modalOverlay.addEventListener("click", closeModal);

  modalDelete.addEventListener("click", function () {
    if (!currentDiaryId) return;
    if (!confirm("이 일기를 삭제하시겠습니까?")) return;

    const diaries = getDiaries().filter(function (d) {
      return d.id !== currentDiaryId;
    });
    saveDiaries(diaries);
    closeModal();
    renderDiaryList();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.classList.contains("open")) {
      closeModal();
    }
  });

  // ── 초기화 ──
  initTheme();
  initFontSize();
  setDefaultDate();
  renderDiaryList();
})();
