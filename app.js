(() => {
  const VOCAB = window.TOEIC_VOCAB || [];
  const TOPICS = window.TOEIC_TOPICS || {};
  const STORAGE_KEY = "toeic_match_progress_v1";

  // ===== Persistent Progress =====
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { bestScore: 0, mastered: [], weak: [] };
      const parsed = JSON.parse(raw);
      return {
        bestScore: Number(parsed.bestScore) || 0,
        mastered: Array.isArray(parsed.mastered) ? parsed.mastered : [],
        weak: Array.isArray(parsed.weak) ? parsed.weak : []
      };
    } catch {
      return { bestScore: 0, mastered: [], weak: [] };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          bestScore: state.bestScore,
          mastered: Array.from(state.mastered),
          weak: Array.from(state.weak)
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  const saved = loadProgress();

  // ===== App State =====
  const state = {
    mode: "column", // "column" | "memory"
    topic: "all",
    level: "all",
    pairCount: 8,
    autoSpeech: true,
    sfxEnabled: true,

    bestScore: saved.bestScore,
    mastered: new Set(saved.mastered),
    weak: new Set(saved.weak),

    // Active round
    roundWords: [],
    matchedIds: new Set(),
    roundMistakes: new Set(),
    score: 0,
    combo: 1,
    maxCombo: 1,
    attempts: 0,
    correctAttempts: 0,
    elapsedSeconds: 0,
    timerId: null,
    timerStarted: false,
    boardLocked: false,

    // Column selection
    selectedEnId: null,
    selectedViId: null,

    // Memory selection
    flippedCards: []
  };

  // ===== DOM Elements =====
  const el = {
    hdrMastered: document.getElementById("hdr-mastered"),
    hdrTotal: document.getElementById("hdr-total"),
    hdrBest: document.getElementById("hdr-best"),

    navTabs: document.querySelectorAll(".nav-tab"),
    viewPlay: document.getElementById("view-play"),
    viewVocab: document.getElementById("view-vocab"),

    modeBtns: document.querySelectorAll(".seg-btn[data-mode]"),
    selectTopic: document.getElementById("select-topic"),
    selectLevel: document.getElementById("select-level"),
    selectPairs: document.getElementById("select-pairs"),
    btnSpeechToggle: document.getElementById("btn-speech-toggle"),
    btnSfxToggle: document.getElementById("btn-sfx-toggle"),
    btnNewGame: document.getElementById("btn-new-game"),

    hudScore: document.getElementById("hud-score"),
    hudCombo: document.getElementById("hud-combo"),
    hudAccuracy: document.getElementById("hud-accuracy"),
    hudTimer: document.getElementById("hud-timer"),
    hudProgressText: document.getElementById("hud-progress-text"),
    hudProgressBar: document.getElementById("hud-progress-bar"),

    contextBanner: document.getElementById("context-banner"),
    contextContent: document.getElementById("context-content"),
    gameBoard: document.getElementById("game-board"),

    // Vocab bank
    vocabSearch: document.getElementById("vocab-search"),
    vocabFilterTopic: document.getElementById("vocab-filter-topic"),
    vocabFilterLevel: document.getElementById("vocab-filter-level"),
    vocabFilterStatus: document.getElementById("vocab-filter-status"),
    btnPracticeWeak: document.getElementById("btn-practice-weak"),
    vocabMeta: document.getElementById("vocab-meta"),
    vocabGrid: document.getElementById("vocab-grid"),

    // Summary Modal
    summaryModal: document.getElementById("summary-modal"),
    btnModalClose: document.getElementById("btn-modal-close"),
    btnModalNew: document.getElementById("btn-modal-new"),
    btnRetryMistakes: document.getElementById("btn-retry-mistakes"),
    mistakeCount: document.getElementById("mistake-count"),
    sumScore: document.getElementById("sum-score"),
    sumTime: document.getElementById("sum-time"),
    sumAccuracy: document.getElementById("sum-accuracy"),
    sumCombo: document.getElementById("sum-combo"),
    sumReviewList: document.getElementById("sum-review-list")
  };

  // ===== Audio (Web Audio API + Web Speech API) =====
  let audioCtx = null;

  function playSfx(type) {
    if (!state.sfxEnabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioCtx) audioCtx = new AudioContext();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const now = audioCtx.currentTime;
    const playTone = (freq, start, duration, wave = "sine", gainPeak = 0.12) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    };

    if (type === "match") {
      playTone(523.25, 0, 0.14, "triangle", 0.12); // C5
      playTone(659.25, 0.08, 0.18, "triangle", 0.12); // E5
    } else if (type === "error") {
      playTone(220, 0, 0.15, "sawtooth", 0.07);
      playTone(185, 0.1, 0.18, "sawtooth", 0.07);
    } else if (type === "win") {
      playTone(523.25, 0, 0.14, "triangle", 0.13);
      playTone(659.25, 0.1, 0.14, "triangle", 0.13);
      playTone(783.99, 0.2, 0.16, "triangle", 0.13);
      playTone(1046.5, 0.32, 0.32, "triangle", 0.15);
    }
  }

  function speakWord(text) {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "en-US";
      utter.rate = 0.94;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors
    }
  }

  // ===== Helpers =====
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function populateTopicSelects() {
    const entries = Object.entries(TOPICS);
    [el.selectTopic, el.vocabFilterTopic].forEach((selectEl) => {
      entries.forEach(([key, info]) => {
        const opt = document.createElement("option");
        opt.value = key;
        opt.textContent = `${info.icon} ${info.label}`;
        selectEl.appendChild(opt);
      });
    });
  }

  function updateHeaderStats() {
    el.hdrMastered.textContent = String(state.mastered.size);
    el.hdrTotal.textContent = String(VOCAB.length);
    el.hdrBest.textContent = String(state.bestScore);
  }

  function setContextBanner(kind, badgeText, htmlContent) {
    el.contextBanner.className = "context-banner" + (kind ? ` ${kind}` : "");
    el.contextBanner.querySelector(".context-badge").textContent = badgeText;
    el.contextContent.innerHTML = htmlContent;
  }

  // ===== Timer =====
  function startTimerIfNeeded() {
    if (state.timerStarted) return;
    state.timerStarted = true;
    state.timerId = setInterval(() => {
      state.elapsedSeconds += 1;
      el.hudTimer.textContent = formatTime(state.elapsedSeconds);
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  // ===== HUD =====
  function updateHud() {
    el.hudScore.textContent = String(state.score);
    el.hudCombo.textContent = `x${state.combo}`;
    const acc =
      state.attempts === 0
        ? 100
        : Math.round((state.correctAttempts / state.attempts) * 100);
    el.hudAccuracy.textContent = `${acc}%`;
    el.hudTimer.textContent = formatTime(state.elapsedSeconds);

    const total = state.roundWords.length;
    const done = state.matchedIds.size;
    el.hudProgressText.textContent = `${done} / ${total} cặp`;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    el.hudProgressBar.style.width = `${pct}%`;
  }

  // ===== Round Setup =====
  function getFilteredPool() {
    return VOCAB.filter((item) => {
      const topicOk = state.topic === "all" || item.topic === state.topic;
      const levelOk = state.level === "all" || item.level === state.level;
      return topicOk && levelOk;
    });
  }

  function startNewRound(customWords = null) {
    stopTimer();
    el.summaryModal.hidden = true;

    let pool = customWords && customWords.length ? customWords : getFilteredPool();
    if (pool.length === 0) {
      pool = VOCAB;
    }

    const count = customWords
      ? Math.min(customWords.length, 12)
      : Math.min(state.pairCount, pool.length);

    state.roundWords = shuffle(pool).slice(0, count);
    state.matchedIds = new Set();
    state.roundMistakes = new Set();
    state.score = 0;
    state.combo = 1;
    state.maxCombo = 1;
    state.attempts = 0;
    state.correctAttempts = 0;
    state.elapsedSeconds = 0;
    state.timerStarted = false;
    state.boardLocked = false;
    state.selectedEnId = null;
    state.selectedViId = null;
    state.flippedCards = [];

    updateHud();
    if (state.mode === "column") {
      setContextBanner(
        "",
        "💡 Mẹo học nhanh",
        "Chọn một thẻ <strong>Tiếng Anh</strong> và một thẻ <strong>Tiếng Việt</strong> tương ứng để ghép cặp."
      );
      renderColumnBoard();
    } else {
      setContextBanner(
        "",
        "🧠 Lật thẻ trí nhớ",
        "Lật 2 thẻ bất kỳ để tìm cặp <strong>Tiếng Anh – Tiếng Việt</strong> khớp nghĩa với nhau."
      );
      renderMemoryBoard();
    }
  }

  // ===== Render Column Match Mode =====
  function renderColumnBoard() {
    const enOrder = shuffle(state.roundWords);
    const viOrder = shuffle(state.roundWords);

    const boardHtml = `
      <div class="columns-board">
        <div class="col-panel">
          <div class="col-header">
            <span class="col-title en">🇺🇸 Tiếng Anh (TOEIC)</span>
            <span class="level-tag">${enOrder.length} thẻ</span>
          </div>
          <div class="cards-stack" id="col-en"></div>
        </div>
        <div class="col-panel">
          <div class="col-header">
            <span class="col-title vi">🇻🇳 Nghĩa Tiếng Việt</span>
            <span class="level-tag">${viOrder.length} thẻ</span>
          </div>
          <div class="cards-stack" id="col-vi"></div>
        </div>
      </div>
    `;
    el.gameBoard.innerHTML = boardHtml;

    const colEn = document.getElementById("col-en");
    const colVi = document.getElementById("col-vi");

    enOrder.forEach((word) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-card en-card";
      btn.dataset.id = word.id;
      btn.innerHTML = `
        <div class="card-main">
          <span class="card-word">${escapeHtml(word.en)}</span>
          <span class="card-sub">
            <span class="pos-tag">${escapeHtml(word.pos)}</span>
            <span>${escapeHtml(word.phonetic)}</span>
            <span class="level-tag">${escapeHtml(word.level)}</span>
          </span>
        </div>
        <span class="speak-btn" role="button" tabindex="0" title="Nghe phát âm" aria-label="Nghe phát âm ${escapeHtml(word.en)}">🔊</span>
      `;

      const speakBtn = btn.querySelector(".speak-btn");
      speakBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        speakWord(word.en);
      });
      speakBtn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          speakWord(word.en);
        }
      });

      btn.addEventListener("click", () => handleColumnEnClick(word, btn));
      colEn.appendChild(btn);
    });

    viOrder.forEach((word) => {
      const topicInfo = TOPICS[word.topic] || { icon: "📘", label: "TOEIC" };
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "match-card vi-card";
      btn.dataset.id = word.id;
      btn.innerHTML = `
        <div class="card-main">
          <span class="card-word">${escapeHtml(word.vi)}</span>
          <span class="card-sub">
            <span>${topicInfo.icon} ${escapeHtml(topicInfo.label)}</span>
          </span>
        </div>
      `;
      btn.addEventListener("click", () => handleColumnViClick(word, btn));
      colVi.appendChild(btn);
    });
  }

  function handleColumnEnClick(word, cardEl) {
    if (state.boardLocked || state.matchedIds.has(word.id)) return;
    startTimerIfNeeded();

    if (state.autoSpeech) {
      speakWord(word.en);
    }

    if (state.selectedEnId === word.id) {
      state.selectedEnId = null;
      cardEl.classList.remove("selected");
      return;
    }

    document
      .querySelectorAll("#col-en .match-card.selected")
      .forEach((c) => c.classList.remove("selected"));
    state.selectedEnId = word.id;
    cardEl.classList.add("selected");

    if (state.selectedViId) {
      evaluateColumnPair();
    }
  }

  function handleColumnViClick(word, cardEl) {
    if (state.boardLocked || state.matchedIds.has(word.id)) return;
    startTimerIfNeeded();

    if (state.selectedViId === word.id) {
      state.selectedViId = null;
      cardEl.classList.remove("selected");
      return;
    }

    document
      .querySelectorAll("#col-vi .match-card.selected")
      .forEach((c) => c.classList.remove("selected"));
    state.selectedViId = word.id;
    cardEl.classList.add("selected");

    if (state.selectedEnId) {
      evaluateColumnPair();
    }
  }

  function evaluateColumnPair() {
    const enId = state.selectedEnId;
    const viId = state.selectedViId;
    const enEl = document.querySelector(`#col-en .match-card[data-id="${enId}"]`);
    const viEl = document.querySelector(`#col-vi .match-card[data-id="${viId}"]`);
    if (!enEl || !viEl) return;

    state.attempts += 1;

    if (enId === viId) {
      const word = state.roundWords.find((w) => w.id === enId);
      handlePairMatched(word, enEl, viEl);
      state.selectedEnId = null;
      state.selectedViId = null;
    } else {
      state.boardLocked = true;
      state.combo = 1;
      state.roundMistakes.add(enId);
      state.weak.add(enId);
      saveProgress();

      enEl.classList.remove("selected");
      viEl.classList.remove("selected");
      enEl.classList.add("wrong");
      viEl.classList.add("wrong");

      playSfx("error");
      const enWord = state.roundWords.find((w) => w.id === enId);
      setContextBanner(
        "error",
        "✕ Chưa khớp",
        `<strong>${escapeHtml(enWord.en)}</strong> (${escapeHtml(enWord.phonetic)}) chưa đúng với nghĩa vừa chọn. Thử lại nhé!`
      );

      updateHud();
      setTimeout(() => {
        enEl.classList.remove("wrong");
        viEl.classList.remove("wrong");
        state.selectedEnId = null;
        state.selectedViId = null;
        state.boardLocked = false;
      }, 420);
    }
  }

  // ===== Render Memory Flip Mode =====
  function renderMemoryBoard() {
    const deck = [];
    state.roundWords.forEach((w) => {
      deck.push({ id: w.id, lang: "en", word: w });
      deck.push({ id: w.id, lang: "vi", word: w });
    });
    const shuffledDeck = shuffle(deck);

    el.gameBoard.innerHTML = `<div class="memory-grid" id="memory-grid"></div>`;
    const grid = document.getElementById("memory-grid");

    shuffledDeck.forEach((cardData, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flip-card";
      btn.dataset.id = cardData.id;
      btn.dataset.lang = cardData.lang;
      btn.dataset.index = String(idx);

      const frontContent =
        cardData.lang === "en"
          ? `
            <span class="flip-lang-pill">🇺🇸 English</span>
            <span class="flip-main-text">${escapeHtml(cardData.word.en)}</span>
            <span class="flip-sub-text">${escapeHtml(cardData.word.pos)} ${escapeHtml(cardData.word.phonetic)}</span>
          `
          : `
            <span class="flip-lang-pill">🇻🇳 Tiếng Việt</span>
            <span class="flip-main-text">${escapeHtml(cardData.word.vi)}</span>
          `;

      btn.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-face flip-back">
            <span class="back-badge">TOEIC</span>
          </div>
          <div class="flip-face flip-front lang-${cardData.lang}">
            ${frontContent}
          </div>
        </div>
      `;

      btn.addEventListener("click", () => handleFlipCardClick(cardData, btn));
      grid.appendChild(btn);
    });
  }

  function handleFlipCardClick(cardData, cardEl) {
    if (
      state.boardLocked ||
      state.matchedIds.has(cardData.id) ||
      cardEl.classList.contains("flipped")
    ) {
      return;
    }

    startTimerIfNeeded();
    cardEl.classList.add("flipped");
    if (cardData.lang === "en" && state.autoSpeech) {
      speakWord(cardData.word.en);
    }

    state.flippedCards.push({ cardData, cardEl });

    if (state.flippedCards.length < 2) return;

    const [first, second] = state.flippedCards;
    state.attempts += 1;

    if (first.cardData.id === second.cardData.id) {
      handlePairMatched(first.cardData.word, first.cardEl, second.cardEl);
      state.flippedCards = [];
    } else {
      state.boardLocked = true;
      state.combo = 1;
      state.roundMistakes.add(first.cardData.id);
      state.roundMistakes.add(second.cardData.id);
      state.weak.add(first.cardData.id);
      state.weak.add(second.cardData.id);
      saveProgress();

      first.cardEl.classList.add("wrong");
      second.cardEl.classList.add("wrong");
      playSfx("error");
      setContextBanner(
        "error",
        "✕ Không khớp",
        "Hai thẻ vừa lật chưa phải là một cặp Anh – Việt tương ứng."
      );
      updateHud();

      setTimeout(() => {
        first.cardEl.classList.remove("flipped", "wrong");
        second.cardEl.classList.remove("flipped", "wrong");
        state.flippedCards = [];
        state.boardLocked = false;
      }, 780);
    }
  }

  // ===== Shared Match Handler =====
  function handlePairMatched(word, elA, elB) {
    elA.classList.remove("selected");
    elB.classList.remove("selected");
    elA.classList.add("matched");
    elB.classList.add("matched");
    elA.disabled = true;
    elB.disabled = true;

    state.matchedIds.add(word.id);
    state.correctAttempts += 1;

    const gained = 100 * state.combo;
    state.score += gained;
    state.combo += 1;
    if (state.combo > state.maxCombo) {
      state.maxCombo = state.combo;
    }

    state.mastered.add(word.id);
    if (!state.roundMistakes.has(word.id)) {
      state.weak.delete(word.id);
    }
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
    }
    saveProgress();
    updateHeaderStats();
    updateHud();

    playSfx("match");
    setContextBanner(
      "success",
      `✓ +${gained} điểm`,
      `<strong>${escapeHtml(word.en)}</strong> = ${escapeHtml(word.vi)} — <em>"${escapeHtml(word.example)}"</em> <span class="ex-vi">(${escapeHtml(word.exampleVi)})</span>`
    );

    if (state.matchedIds.size === state.roundWords.length) {
      finishRound();
    }
  }

  function finishRound() {
    stopTimer();
    playSfx("win");

    const acc =
      state.attempts === 0
        ? 100
        : Math.round((state.correctAttempts / state.attempts) * 100);

    // Time bonus
    const timeBonus = Math.max(0, 180 - state.elapsedSeconds) * 2;
    state.score += timeBonus;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      saveProgress();
      updateHeaderStats();
    }
    updateHud();

    el.sumScore.textContent = String(state.score);
    el.sumTime.textContent = formatTime(state.elapsedSeconds);
    el.sumAccuracy.textContent = `${acc}%`;
    el.sumCombo.textContent = `x${state.maxCombo}`;

    const mistakes = state.roundWords.filter((w) => state.roundMistakes.has(w.id));
    if (mistakes.length > 0) {
      el.btnRetryMistakes.hidden = false;
      el.mistakeCount.textContent = String(mistakes.length);
    } else {
      el.btnRetryMistakes.hidden = true;
    }

    // Sort missed words first in summary
    const sortedReview = [...state.roundWords].sort((a, b) => {
      const aMiss = state.roundMistakes.has(a.id) ? 0 : 1;
      const bMiss = state.roundMistakes.has(b.id) ? 0 : 1;
      return aMiss - bMiss;
    });

    el.sumReviewList.innerHTML = "";
    sortedReview.forEach((word) => {
      const missed = state.roundMistakes.has(word.id);
      const row = document.createElement("div");
      row.className = `review-row${missed ? " missed" : ""}`;
      row.innerHTML = `
        <div class="review-row-main">
          <div class="review-row-top">
            <strong>${escapeHtml(word.en)}</strong>
            <span class="pos-tag">${escapeHtml(word.pos)}</span>
            <span class="vocab-phonetic">${escapeHtml(word.phonetic)}</span>
            ${missed ? '<span class="status-badge weak">Cần ôn</span>' : '<span class="status-badge mastered">Chuẩn</span>'}
          </div>
          <div class="review-row-vi">${escapeHtml(word.vi)}</div>
        </div>
        <button type="button" class="speak-btn" title="Nghe phát âm">🔊</button>
      `;
      row.querySelector(".speak-btn").addEventListener("click", () => speakWord(word.en));
      el.sumReviewList.appendChild(row);
    });

    setTimeout(() => {
      el.summaryModal.hidden = false;
    }, 350);
  }

  // ===== Vocabulary Bank =====
  function renderVocabBank() {
    const query = el.vocabSearch.value.trim().toLowerCase();
    const topic = el.vocabFilterTopic.value;
    const level = el.vocabFilterLevel.value;
    const status = el.vocabFilterStatus.value;

    const filtered = VOCAB.filter((w) => {
      if (topic !== "all" && w.topic !== topic) return false;
      if (level !== "all" && w.level !== level) return false;

      const isWeak = state.weak.has(w.id);
      const isMastered = state.mastered.has(w.id);
      if (status === "mastered" && !isMastered) return false;
      if (status === "weak" && !isWeak) return false;
      if (status === "unseen" && (isMastered || isWeak)) return false;

      if (query) {
        const hay = `${w.en} ${w.vi} ${w.example} ${w.exampleVi}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    el.vocabMeta.textContent = `Hiển thị ${filtered.length} / ${VOCAB.length} từ vựng TOEIC`;
    el.vocabGrid.innerHTML = "";

    if (filtered.length === 0) {
      el.vocabGrid.innerHTML = `<p style="color:var(--text-muted)">Không tìm thấy từ vựng phù hợp bộ lọc.</p>`;
      return;
    }

    filtered.forEach((w) => {
      const topicInfo = TOPICS[w.topic] || { icon: "📘", label: "TOEIC" };
      let statusBadge = `<span class="status-badge unseen">Chưa học</span>`;
      if (state.weak.has(w.id)) {
        statusBadge = `<span class="status-badge weak">Hay sai</span>`;
      } else if (state.mastered.has(w.id)) {
        statusBadge = `<span class="status-badge mastered">Đã thuộc</span>`;
      }

      const card = document.createElement("article");
      card.className = "vocab-card";
      card.innerHTML = `
        <div class="vocab-card-top">
          <div>
            <div class="vocab-en">${escapeHtml(w.en)} <span class="pos-tag">${escapeHtml(w.pos)}</span></div>
            <div class="vocab-phonetic">${escapeHtml(w.phonetic)}</div>
          </div>
          <button type="button" class="speak-btn" title="Nghe phát âm">🔊</button>
        </div>
        <div class="vocab-vi">${escapeHtml(w.vi)}</div>
        <div class="vocab-example">
          <strong>${escapeHtml(w.example)}</strong>
          <span>${escapeHtml(w.exampleVi)}</span>
        </div>
        <div class="vocab-badges">
          <span class="level-tag">${topicInfo.icon} ${escapeHtml(topicInfo.label)}</span>
          <span class="level-tag">${escapeHtml(w.level)}</span>
          ${statusBadge}
        </div>
      `;
      card.querySelector(".speak-btn").addEventListener("click", () => speakWord(w.en));
      el.vocabGrid.appendChild(card);
    });
  }

  // ===== Event Wiring =====
  function switchView(viewName) {
    el.navTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.view === viewName);
    });
    el.viewPlay.classList.toggle("active", viewName === "play");
    el.viewVocab.classList.toggle("active", viewName === "vocab");
    const viewG11 = document.getElementById("view-grade11");
    if (viewG11) {
      viewG11.classList.toggle("active", viewName === "grade11");
    }
    if (viewName === "vocab") {
      renderVocabBank();
    }
  }

  el.navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  });

  el.modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.mode === btn.dataset.mode) return;
      state.mode = btn.dataset.mode;
      el.modeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      startNewRound();
    });
  });

  el.selectTopic.addEventListener("change", () => {
    state.topic = el.selectTopic.value;
    startNewRound();
  });

  el.selectLevel.addEventListener("change", () => {
    state.level = el.selectLevel.value;
    startNewRound();
  });

  el.selectPairs.addEventListener("change", () => {
    state.pairCount = Number(el.selectPairs.value) || 8;
    startNewRound();
  });

  el.btnSpeechToggle.addEventListener("click", () => {
    state.autoSpeech = !state.autoSpeech;
    el.btnSpeechToggle.classList.toggle("active", state.autoSpeech);
  });

  el.btnSfxToggle.addEventListener("click", () => {
    state.sfxEnabled = !state.sfxEnabled;
    el.btnSfxToggle.classList.toggle("active", state.sfxEnabled);
  });

  el.btnNewGame.addEventListener("click", () => startNewRound());
  el.btnModalNew.addEventListener("click", () => startNewRound());
  el.btnModalClose.addEventListener("click", () => {
    el.summaryModal.hidden = true;
  });

  el.btnRetryMistakes.addEventListener("click", () => {
    const mistakes = state.roundWords.filter((w) => state.roundMistakes.has(w.id));
    if (mistakes.length > 0) {
      startNewRound(mistakes);
    }
  });

  el.btnPracticeWeak.addEventListener("click", () => {
    const weakList = VOCAB.filter((w) => state.weak.has(w.id));
    if (weakList.length === 0) {
      alert("Bạn chưa có từ nào bị sai! Hãy chơi một vài ván hoặc luyện tiếp các từ mới.");
      return;
    }
    switchView("play");
    startNewRound(weakList);
  });

  [el.vocabSearch, el.vocabFilterTopic, el.vocabFilterLevel, el.vocabFilterStatus].forEach(
    (inputEl) => {
      inputEl.addEventListener("input", renderVocabBank);
      inputEl.addEventListener("change", renderVocabBank);
    }
  );

  // ===== Init =====
  populateTopicSelects();
  updateHeaderStats();
  startNewRound();
})();
