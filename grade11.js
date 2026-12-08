(() => {
  const UNITS = window.G11_UNITS || {};
  const VOCAB = window.G11_VOCAB || [];
  const SCRAMBLE_DATA = window.G11_SCRAMBLE_SENTENCES || [];
  const QUIZ_DATA = window.G11_QUIZ_ITEMS || [];

  const g11State = {
    subtab: "vocab", // "vocab" | "grammar"
    vocabMode: "flash3s", // "flash3s" | "typing"
    vocabTopic: "all",
    vocabLevel: "all",
    grammarMode: "scramble", // "scramble" | "quiz"
    grammarTopic: "all",
    grammarLevel: "all",
    score: 0,

    // Flash 3s state
    flashTimerId: null,
    flashIntervalId: null,
    flashLocked: false,
    flashFlipped: [],
    flashMatched: new Set(),
    flashWords: [],

    // Typing state
    typingList: [],
    typingIndex: 0,
    typingChecked: false,
    typingHintLevel: 0,

    // Grammar scramble state
    scrambleList: [],
    scrambleIndex: 0,
    scrambleBank: [],
    scramblePlaced: [], // array of bank indices
    scrambleChecked: false,

    // Grammar quiz state
    quizList: [],
    quizIndex: 0,
    quizAnswered: false
  };

  const el = {
    subtabs: document.querySelectorAll(".g11-subtab"),
    vocabPanel: document.getElementById("g11-vocab-panel"),
    grammarPanel: document.getElementById("g11-grammar-panel"),
    totalScore: document.getElementById("g11-total-score"),

    vocabModeBtns: document.querySelectorAll("[data-g11vmode]"),
    vocabTopicSelect: document.getElementById("g11-vocab-topic"),
    vocabLevelSelect: document.getElementById("g11-vocab-level"),
    vocabRestart: document.getElementById("g11-vocab-restart"),
    vocabStatus: document.getElementById("g11-vocab-status"),
    vocabBoard: document.getElementById("g11-vocab-board"),

    grammarModeBtns: document.querySelectorAll("[data-g11gmode]"),
    grammarTopicSelect: document.getElementById("g11-grammar-topic"),
    grammarLevelSelect: document.getElementById("g11-grammar-level"),
    grammarRestart: document.getElementById("g11-grammar-restart"),
    guideTitle: document.getElementById("g11-guide-title"),
    guideFormula: document.getElementById("g11-guide-formula"),
    guideTip: document.getElementById("g11-guide-tip"),
    grammarBoard: document.getElementById("g11-grammar-board")
  };

  if (!el.vocabBoard || !el.grammarBoard) return;

  // ===== Helpers =====
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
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
      // ignore
    }
  }

  function addScore(points) {
    g11State.score += points;
    el.totalScore.textContent = String(g11State.score);
  }

  function setVocabStatus(kind, badge, html) {
    el.vocabStatus.className = "context-banner" + (kind ? ` ${kind}` : "");
    el.vocabStatus.querySelector(".context-badge").textContent = badge;
    el.vocabStatus.querySelector(".context-content").innerHTML = html;
  }

  function populateSelects() {
    Object.entries(UNITS).forEach(([key, info]) => {
      const optV = document.createElement("option");
      optV.value = key;
      optV.textContent = `${info.icon} ${info.label} (${info.viTitle})`;
      el.vocabTopicSelect.appendChild(optV);

      const optG = document.createElement("option");
      optG.value = key;
      optG.textContent = `${info.icon} ${info.short}: ${info.grammarLabel}`;
      el.grammarTopicSelect.appendChild(optG);
    });
  }

  // ===== VOCAB GAME 1: 3-SECOND FLASH & MATCH (8 PAIRS) =====
  function clearFlashTimers() {
    if (g11State.flashTimerId) {
      clearTimeout(g11State.flashTimerId);
      g11State.flashTimerId = null;
    }
    if (g11State.flashIntervalId) {
      clearInterval(g11State.flashIntervalId);
      g11State.flashIntervalId = null;
    }
  }

  function matchesLevel(item, selectedLevel) {
    if (selectedLevel === "all") return true;
    const itemLevel = item.level || "standard";
    return itemLevel === selectedLevel;
  }

  function startFlash3sGame() {
    clearFlashTimers();
    let pool = VOCAB.filter(
      (w) =>
        (g11State.vocabTopic === "all" || w.unit === g11State.vocabTopic) &&
        matchesLevel(w, g11State.vocabLevel)
    );
    if (pool.length < 8 && g11State.vocabTopic !== "all") {
      // Keep the student inside their selected Unit by including other levels of the same Unit
      const sameUnit = VOCAB.filter((w) => w.unit === g11State.vocabTopic);
      const existingIds = new Set(pool.map((w) => w.id));
      pool = pool.concat(sameUnit.filter((w) => !existingIds.has(w.id)));
    }
    if (pool.length < 8) {
      pool = VOCAB.filter((w) => matchesLevel(w, g11State.vocabLevel));
    }
    if (pool.length < 8) pool = VOCAB;

    const peekSeconds = g11State.vocabLevel === "basic" ? 5 : 3;

    g11State.flashWords = shuffle(pool).slice(0, 8);
    g11State.flashMatched = new Set();
    g11State.flashFlipped = [];
    g11State.flashLocked = true;

    const deck = [];
    g11State.flashWords.forEach((w) => {
      deck.push({ id: w.id, lang: "en", word: w });
      deck.push({ id: w.id, lang: "vi", word: w });
    });
    const shuffledDeck = shuffle(deck);

    setVocabStatus(
      "",
      `⏱️ Ghi nhớ ${peekSeconds} giây`,
      `Hãy ghi nhớ vị trí <strong>8 cặp từ${g11State.vocabLevel === "basic" ? " Cơ bản (Lấy lại gốc)" : " Lớp 11"}</strong> trước khi thẻ úp xuống!`
    );

    el.vocabBoard.innerHTML = `
      <div class="countdown-bar-wrap" id="g11-countdown-wrap">
        <span class="countdown-label" id="g11-countdown-text">👀 Ghi nhớ: ${peekSeconds}.0s</span>
        <div class="countdown-track">
          <div class="countdown-fill" id="g11-countdown-fill" style="width: 100%"></div>
        </div>
      </div>
      <div class="memory-grid" id="g11-flash-grid"></div>
    `;

    const grid = document.getElementById("g11-flash-grid");
    const cardEls = [];

    shuffledDeck.forEach((cardData) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flip-card flipped"; // Start face-up for 3 seconds!
      btn.dataset.id = cardData.id;
      btn.dataset.lang = cardData.lang;

      const front =
        cardData.lang === "en"
          ? `<span class="flip-lang-pill">🇺🇸 English</span>
             <span class="flip-main-text">${escapeHtml(cardData.word.en)}</span>
             <span class="flip-sub-text">${escapeHtml(cardData.word.pos)} ${escapeHtml(cardData.word.phonetic)}</span>`
          : `<span class="flip-lang-pill">🇻🇳 Tiếng Việt</span>
             <span class="flip-main-text">${escapeHtml(cardData.word.vi)}</span>`;

      btn.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-face flip-back"><span class="back-badge">LỚP 11</span></div>
          <div class="flip-face flip-front lang-${cardData.lang}">${front}</div>
        </div>
      `;

      btn.addEventListener("click", () => handleFlashCardClick(cardData, btn));
      grid.appendChild(btn);
      cardEls.push(btn);
    });

    // 3s or 5s countdown
    const startMs = Date.now();
    const totalMs = peekSeconds * 1000;
    const fillEl = document.getElementById("g11-countdown-fill");
    const textEl = document.getElementById("g11-countdown-text");
    const wrapEl = document.getElementById("g11-countdown-wrap");

    g11State.flashIntervalId = setInterval(() => {
      const elapsed = Date.now() - startMs;
      const leftMs = Math.max(0, totalMs - elapsed);
      const pct = Math.round((leftMs / totalMs) * 100);
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (textEl) textEl.textContent = `👀 Ghi nhớ: ${(leftMs / 1000).toFixed(1)}s`;
    }, 80);

    g11State.flashTimerId = setTimeout(() => {
      clearFlashTimers();
      cardEls.forEach((c) => c.classList.remove("flipped"));
      if (wrapEl) wrapEl.style.display = "none";
      g11State.flashLocked = false;
      setVocabStatus(
        "",
        "🧠 Bắt đầu ghép!",
        "Tất cả thẻ đã úp xuống. Hãy lật các cặp <strong>Anh – Việt</strong> khớp với nhau!"
      );
    }, totalMs);
  }

  function handleFlashCardClick(cardData, cardEl) {
    if (
      g11State.flashLocked ||
      g11State.flashMatched.has(cardData.id) ||
      cardEl.classList.contains("flipped")
    ) {
      return;
    }

    cardEl.classList.add("flipped");
    if (cardData.lang === "en") speakWord(cardData.word.en);

    g11State.flashFlipped.push({ cardData, cardEl });
    if (g11State.flashFlipped.length < 2) return;

    const [first, second] = g11State.flashFlipped;
    if (first.cardData.id === second.cardData.id) {
      g11State.flashMatched.add(first.cardData.id);
      first.cardEl.classList.add("matched");
      second.cardEl.classList.add("matched");
      first.cardEl.disabled = true;
      second.cardEl.disabled = true;
      g11State.flashFlipped = [];
      addScore(100);

      const w = first.cardData.word;
      setVocabStatus(
        "success",
        `✓ Khớp (${g11State.flashMatched.size}/8)`,
        `<strong>${escapeHtml(w.en)}</strong> = ${escapeHtml(w.vi)} — <em>"${escapeHtml(w.example)}"</em>`
      );

      if (g11State.flashMatched.size === g11State.flashWords.length) {
        setVocabStatus(
          "success",
          "🎉 Hoàn thành!",
          `Xuất sắc! Bạn đã ghi nhớ và ghép đúng cả <strong>8 cặp từ Lớp 11</strong>. Bấm <strong>Bắt đầu ván mới</strong> để chơi tiếp.`
        );
      }
    } else {
      g11State.flashLocked = true;
      first.cardEl.classList.add("wrong");
      second.cardEl.classList.add("wrong");
      setVocabStatus("error", "✕ Chưa khớp", "Hai thẻ vừa chọn chưa đúng cặp. Thử lại nhé!");

      setTimeout(() => {
        first.cardEl.classList.remove("flipped", "wrong");
        second.cardEl.classList.remove("flipped", "wrong");
        g11State.flashFlipped = [];
        g11State.flashLocked = false;
      }, 700);
    }
  }

  // ===== VOCAB GAME 2: TYPE ENGLISH WORD FROM VIETNAMESE =====
  function startTypingGame() {
    clearFlashTimers();
    let pool = VOCAB.filter(
      (w) =>
        (g11State.vocabTopic === "all" || w.unit === g11State.vocabTopic) &&
        matchesLevel(w, g11State.vocabLevel)
    );
    if (pool.length === 0 && g11State.vocabTopic !== "all") {
      pool = VOCAB.filter((w) => w.unit === g11State.vocabTopic);
    }
    if (pool.length === 0) {
      pool = VOCAB.filter((w) => matchesLevel(w, g11State.vocabLevel));
    }
    if (pool.length === 0) pool = VOCAB;

    g11State.typingList = shuffle(pool).slice(0, 10);
    g11State.typingIndex = 0;
    g11State.typingChecked = false;
    g11State.typingHintLevel = 0;

    setVocabStatus(
      "",
      "⌨️ Gõ từ vựng",
      "Nhìn nghĩa tiếng Việt và gõ lại <strong>từ/cụm từ tiếng Anh</strong> chính xác."
    );
    renderTypingQuestion();
  }

  function renderTypingQuestion() {
    const word = g11State.typingList[g11State.typingIndex];
    if (!word) return;

    const unitInfo = UNITS[word.unit] || { icon: "📘", label: "Lớp 11" };
    const total = g11State.typingList.length;
    const idx = g11State.typingIndex + 1;

    const maskedHint = word.en
      .split(" ")
      .map((part) => (part.length > 1 ? part[0] + " " + "_ ".repeat(part.length - 1).trim() : part))
      .join("   ");

    el.vocabBoard.innerHTML = `
      <div class="typing-card">
        <div class="typing-meta-row">
          <span>${unitInfo.icon} ${escapeHtml(unitInfo.label)} • <span class="pos-tag">${escapeHtml(word.pos)}</span></span>
          <strong>Câu ${idx} / ${total}</strong>
        </div>

        <div class="typing-prompt-vi">${escapeHtml(word.vi)}</div>

        <div class="typing-hint-line">
          <span>Gợi ý độ dài: <strong>${word.en.length} ký tự</strong></span>
          <span id="g11-typing-hint-text" style="display:none;">• Gợi ý chữ đầu: <code>${escapeHtml(maskedHint)}</code></span>
        </div>

        <div class="typing-input-row">
          <input
            type="text"
            id="g11-typing-input"
            class="typing-input"
            placeholder="Nhập từ tiếng Anh..."
            autocomplete="off"
            spellcheck="false"
          />
          <button type="button" id="g11-typing-check" class="btn-primary">Kiểm tra</button>
        </div>

        <div class="typing-actions">
          <button type="button" id="g11-typing-hint-btn" class="btn-secondary">💡 Gợi ý chữ đầu</button>
          <button type="button" id="g11-typing-speak-btn" class="btn-secondary">🔊 Nghe phát âm</button>
          <button type="button" id="g11-typing-next-btn" class="btn-primary" style="display:none; margin-left:auto;">
            ${idx < total ? "Câu tiếp theo →" : "Hoàn thành 🎉"}
          </button>
        </div>

        <div class="typing-feedback" id="g11-typing-feedback"></div>
      </div>
    `;

    const inputEl = document.getElementById("g11-typing-input");
    const checkBtn = document.getElementById("g11-typing-check");
    const hintBtn = document.getElementById("g11-typing-hint-btn");
    const speakBtn = document.getElementById("g11-typing-speak-btn");
    const nextBtn = document.getElementById("g11-typing-next-btn");
    const feedbackEl = document.getElementById("g11-typing-feedback");

    inputEl.focus();

    hintBtn.addEventListener("click", () => {
      document.getElementById("g11-typing-hint-text").style.display = "inline";
      inputEl.focus();
    });

    speakBtn.addEventListener("click", () => {
      speakWord(word.en);
      inputEl.focus();
    });

    const submitAnswer = () => {
      if (g11State.typingChecked) {
        nextBtn.click();
        return;
      }
      const userVal = inputEl.value.trim().toLowerCase().replace(/\s+/g, " ");
      const targetVal = word.en.trim().toLowerCase();
      if (!userVal) return;

      g11State.typingChecked = true;
      inputEl.disabled = true;
      checkBtn.disabled = true;
      nextBtn.style.display = "inline-flex";

      if (userVal === targetVal) {
        addScore(100);
        inputEl.classList.add("correct");
        feedbackEl.className = "typing-feedback show ok";
        feedbackEl.innerHTML = `
          <strong>✓ Chính xác! +100 điểm</strong><br/>
          <strong>${escapeHtml(word.en)}</strong> ${escapeHtml(word.phonetic)}<br/>
          <em>"${escapeHtml(word.example)}"</em> (${escapeHtml(word.exampleVi)})
        `;
        speakWord(word.en);
      } else {
        inputEl.classList.add("wrong");
        feedbackEl.className = "typing-feedback show err";
        feedbackEl.innerHTML = `
          <strong>✕ Chưa đúng!</strong> Đáp án đúng là: <strong>${escapeHtml(word.en)}</strong> ${escapeHtml(word.phonetic)}<br/>
          <em>"${escapeHtml(word.example)}"</em> (${escapeHtml(word.exampleVi)})
        `;
      }
    };

    checkBtn.addEventListener("click", submitAnswer);
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submitAnswer();
      }
    });

    nextBtn.addEventListener("click", () => {
      if (g11State.typingIndex + 1 < g11State.typingList.length) {
        g11State.typingIndex += 1;
        g11State.typingChecked = false;
        renderTypingQuestion();
      } else {
        el.vocabBoard.innerHTML = `
          <div class="typing-card" style="text-align:center;">
            <h3>🎉 Hoàn thành bộ 10 từ vựng Lớp 11!</h3>
            <p style="color:var(--text-muted)">Tổng điểm Lớp 11 hiện tại của bạn: <strong>${g11State.score}</strong></p>
            <button type="button" id="g11-typing-replay" class="btn-primary">↻ Chơi lượt mới</button>
          </div>
        `;
        document.getElementById("g11-typing-replay").addEventListener("click", startTypingGame);
      }
    });
  }

  function startVocabGame() {
    if (g11State.vocabMode === "flash3s") {
      startFlash3sGame();
    } else {
      startTypingGame();
    }
  }

  // ===== GRAMMAR GUIDE =====
  function updateGrammarGuide(unitKey) {
    const key = unitKey && unitKey !== "all" ? unitKey : null;
    if (key && UNITS[key]) {
      const info = UNITS[key];
      el.guideTitle.textContent = `${info.icon} ${info.label} — ${info.grammarLabel}`;
      el.guideFormula.textContent = info.formula;
      el.guideTip.textContent = info.tip;
    } else {
      el.guideTitle.textContent = "📚 Ngữ pháp theo chương trình Tiếng Anh Lớp 11 (10 Units)";
      el.guideFormula.textContent =
        "Unit 1: Tenses • Unit 2: Modals • Unit 3: Linking Verbs • Unit 4: Gerunds • Unit 5: Participles • Unit 6–10...";
      el.guideTip.textContent =
        "Chọn một Unit cụ thể ở trên để học đúng bài đang học trên lớp, hoặc luyện tổng hợp cả 10 Units.";
    }
  }

  // ===== GRAMMAR GAME 1: SENTENCE SCRAMBLE =====
  function startScrambleGame() {
    let pool = SCRAMBLE_DATA.filter(
      (s) =>
        (g11State.grammarTopic === "all" || s.unit === g11State.grammarTopic) &&
        matchesLevel(s, g11State.grammarLevel)
    );
    if (pool.length === 0 && g11State.grammarTopic !== "all") {
      pool = SCRAMBLE_DATA.filter((s) => s.unit === g11State.grammarTopic);
    }
    if (pool.length === 0) {
      pool = SCRAMBLE_DATA.filter((s) => matchesLevel(s, g11State.grammarLevel));
    }
    if (pool.length === 0) pool = SCRAMBLE_DATA;

    g11State.scrambleList = shuffle(pool);
    g11State.scrambleIndex = 0;
    renderScrambleQuestion();
  }

  function renderScrambleQuestion() {
    const item = g11State.scrambleList[g11State.scrambleIndex];
    if (!item) return;

    const unitInfo = UNITS[item.unit] || { icon: "📘", short: "Lớp 11", grammarLabel: "Ngữ pháp Lớp 11" };
    if (g11State.grammarTopic === "all") {
      updateGrammarGuide(item.unit);
    } else {
      updateGrammarGuide(g11State.grammarTopic);
    }

    g11State.scrambleBank = shuffle(item.words.map((w, i) => ({ text: w, origIdx: i })));
    g11State.scramblePlaced = [];
    g11State.scrambleChecked = false;

    const total = g11State.scrambleList.length;
    const idx = g11State.scrambleIndex + 1;

    el.grammarBoard.innerHTML = `
      <div class="sentence-builder-card">
        <div class="typing-meta-row">
          <span class="level-tag">${unitInfo.icon} ${escapeHtml(unitInfo.short)}: ${escapeHtml(unitInfo.grammarLabel)}</span>
          <strong>Câu ${idx} / ${total}</strong>
        </div>

        <div class="builder-vi">🇻🇳 ${escapeHtml(item.vi)}</div>

        <div class="sentence-dropzone" id="g11-dropzone">
          <span class="dropzone-placeholder">Bấm vào các thẻ từ bên dưới theo đúng thứ tự để ghép câu...</span>
        </div>

        <div class="word-bank" id="g11-word-bank"></div>

        <div class="typing-actions">
          <button type="button" id="g11-scr-clear" class="btn-secondary">↺ Xóa làm lại</button>
          <button type="button" id="g11-scr-check" class="btn-primary">✓ Kiểm tra câu</button>
          <button type="button" id="g11-scr-speak" class="btn-secondary" style="display:none;">🔊 Nghe câu</button>
          <button type="button" id="g11-scr-next" class="btn-primary" style="display:none; margin-left:auto;">
            ${idx < total ? "Câu tiếp theo →" : "Hoàn thành 🎉"}
          </button>
        </div>

        <div class="typing-feedback" id="g11-scr-feedback"></div>
      </div>
    `;

    renderScrambleChips(item);

    document.getElementById("g11-scr-clear").addEventListener("click", () => {
      if (g11State.scrambleChecked) return;
      g11State.scramblePlaced = [];
      renderScrambleChips(item);
    });

    document.getElementById("g11-scr-check").addEventListener("click", () => {
      if (g11State.scrambleChecked) return;
      if (g11State.scramblePlaced.length !== g11State.scrambleBank.length) {
        const fb = document.getElementById("g11-scr-feedback");
        fb.className = "typing-feedback show err";
        fb.innerHTML = "Hãy sắp xếp hết tất cả các thẻ từ trước khi kiểm tra nhé!";
        return;
      }

      g11State.scrambleChecked = true;
      const built = g11State.scramblePlaced.map((bi) => g11State.scrambleBank[bi].text).join(" ");
      const target = item.words.join(" ");
      const dropzone = document.getElementById("g11-dropzone");
      const fb = document.getElementById("g11-scr-feedback");
      const nextBtn = document.getElementById("g11-scr-next");
      const speakBtn = document.getElementById("g11-scr-speak");

      nextBtn.style.display = "inline-flex";
      speakBtn.style.display = "inline-flex";
      speakBtn.onclick = () => speakWord(target);

      if (built === target) {
        addScore(120);
        dropzone.classList.add("correct");
        fb.className = "typing-feedback show ok";
        fb.innerHTML = `<strong>✓ Chính xác! +120 điểm</strong><br/>${escapeHtml(item.explain)}`;
        speakWord(target);
      } else {
        dropzone.classList.add("wrong");
        fb.className = "typing-feedback show err";
        fb.innerHTML = `
          <strong>✕ Chưa đúng thứ tự!</strong><br/>
          Đáp án đúng: <strong>${escapeHtml(target)}</strong><br/>
          ${escapeHtml(item.explain)}
        `;
      }
    });

    document.getElementById("g11-scr-next").addEventListener("click", () => {
      if (g11State.scrambleIndex + 1 < g11State.scrambleList.length) {
        g11State.scrambleIndex += 1;
        renderScrambleQuestion();
      } else {
        startScrambleGame();
      }
    });
  }

  function renderScrambleChips() {
    const dropzone = document.getElementById("g11-dropzone");
    const bankEl = document.getElementById("g11-word-bank");
    if (!dropzone || !bankEl) return;

    dropzone.innerHTML = "";
    if (g11State.scramblePlaced.length === 0) {
      dropzone.innerHTML = `<span class="dropzone-placeholder">Bấm vào các thẻ từ bên dưới theo đúng thứ tự để ghép câu...</span>`;
    } else {
      g11State.scramblePlaced.forEach((bankIdx, pos) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "word-chip placed";
        chip.textContent = g11State.scrambleBank[bankIdx].text;
        chip.addEventListener("click", () => {
          if (g11State.scrambleChecked) return;
          g11State.scramblePlaced.splice(pos, 1);
          renderScrambleChips();
        });
        dropzone.appendChild(chip);
      });
    }

    bankEl.innerHTML = "";
    g11State.scrambleBank.forEach((entry, bankIdx) => {
      const isUsed = g11State.scramblePlaced.includes(bankIdx);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `word-chip${isUsed ? " used" : ""}`;
      chip.textContent = entry.text;
      chip.disabled = isUsed;
      chip.addEventListener("click", () => {
        if (g11State.scrambleChecked || isUsed) return;
        g11State.scramblePlaced.push(bankIdx);
        renderScrambleChips();
      });
      bankEl.appendChild(chip);
    });
  }

  // ===== GRAMMAR GAME 2: GAP-FILL QUIZ =====
  function startQuizGame() {
    let pool = QUIZ_DATA.filter(
      (q) =>
        (g11State.grammarTopic === "all" || q.unit === g11State.grammarTopic) &&
        matchesLevel(q, g11State.grammarLevel)
    );
    if (pool.length === 0 && g11State.grammarTopic !== "all") {
      pool = QUIZ_DATA.filter((q) => q.unit === g11State.grammarTopic);
    }
    if (pool.length === 0) {
      pool = QUIZ_DATA.filter((q) => matchesLevel(q, g11State.grammarLevel));
    }
    if (pool.length === 0) pool = QUIZ_DATA;

    g11State.quizList = shuffle(pool);
    g11State.quizIndex = 0;
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const item = g11State.quizList[g11State.quizIndex];
    if (!item) return;

    const unitInfo = UNITS[item.unit] || { icon: "📘", short: "Lớp 11", grammarLabel: "Ngữ pháp Lớp 11" };
    updateGrammarGuide(g11State.grammarTopic === "all" ? item.unit : g11State.grammarTopic);
    g11State.quizAnswered = false;

    const total = g11State.quizList.length;
    const idx = g11State.quizIndex + 1;

    el.grammarBoard.innerHTML = `
      <div class="sentence-builder-card">
        <div class="typing-meta-row">
          <span class="level-tag">${unitInfo.icon} ${escapeHtml(unitInfo.short)}: ${escapeHtml(unitInfo.grammarLabel)}</span>
          <strong>Câu ${idx} / ${total}</strong>
        </div>

        <div class="quiz-sentence">${escapeHtml(item.sentence)}</div>

        <div class="quiz-options" id="g11-quiz-options"></div>

        <div class="typing-actions">
          <button type="button" id="g11-quiz-next" class="btn-primary" style="display:none; margin-left:auto;">
            ${idx < total ? "Câu tiếp theo →" : "Chơi lại từ đầu ↻"}
          </button>
        </div>

        <div class="typing-feedback" id="g11-quiz-feedback"></div>
      </div>
    `;

    const optsEl = document.getElementById("g11-quiz-options");
    const fbEl = document.getElementById("g11-quiz-feedback");
    const nextBtn = document.getElementById("g11-quiz-next");

    item.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => {
        if (g11State.quizAnswered) return;
        g11State.quizAnswered = true;

        const allBtns = optsEl.querySelectorAll(".quiz-opt-btn");
        allBtns.forEach((b) => {
          b.disabled = true;
          if (b.textContent === item.answer) b.classList.add("correct");
        });

        if (opt === item.answer) {
          addScore(80);
          fbEl.className = "typing-feedback show ok";
          fbEl.innerHTML = `<strong>✓ Chính xác! +80 điểm</strong><br/>${escapeHtml(item.explain)}`;
        } else {
          btn.classList.add("wrong");
          fbEl.className = "typing-feedback show err";
          fbEl.innerHTML = `<strong>✕ Chưa đúng!</strong> Đáp án: <strong>${escapeHtml(item.answer)}</strong><br/>${escapeHtml(item.explain)}`;
        }
        nextBtn.style.display = "inline-flex";
      });
      optsEl.appendChild(btn);
    });

    nextBtn.addEventListener("click", () => {
      if (g11State.quizIndex + 1 < g11State.quizList.length) {
        g11State.quizIndex += 1;
        renderQuizQuestion();
      } else {
        startQuizGame();
      }
    });
  }

  function startGrammarGame() {
    if (g11State.grammarMode === "scramble") {
      startScrambleGame();
    } else {
      startQuizGame();
    }
  }

  // ===== Event Wiring =====
  el.subtabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      g11State.subtab = tab.dataset.g11tab;
      el.subtabs.forEach((t) => t.classList.toggle("active", t === tab));
      el.vocabPanel.classList.toggle("active", g11State.subtab === "vocab");
      el.grammarPanel.classList.toggle("active", g11State.subtab === "grammar");
    });
  });

  el.vocabModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      g11State.vocabMode = btn.dataset.g11vmode;
      el.vocabModeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      startVocabGame();
    });
  });

  el.vocabTopicSelect.addEventListener("change", () => {
    g11State.vocabTopic = el.vocabTopicSelect.value;
    startVocabGame();
  });

  if (el.vocabLevelSelect) {
    el.vocabLevelSelect.addEventListener("change", () => {
      g11State.vocabLevel = el.vocabLevelSelect.value;
      startVocabGame();
    });
  }

  el.vocabRestart.addEventListener("click", startVocabGame);

  el.grammarModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      g11State.grammarMode = btn.dataset.g11gmode;
      el.grammarModeBtns.forEach((b) => b.classList.toggle("active", b === btn));
      startGrammarGame();
    });
  });

  el.grammarTopicSelect.addEventListener("change", () => {
    g11State.grammarTopic = el.grammarTopicSelect.value;
    updateGrammarGuide(g11State.grammarTopic);
    startGrammarGame();
  });

  if (el.grammarLevelSelect) {
    el.grammarLevelSelect.addEventListener("change", () => {
      g11State.grammarLevel = el.grammarLevelSelect.value;
      startGrammarGame();
    });
  }

  el.grammarRestart.addEventListener("click", startGrammarGame);

  // ===== Init =====
  populateSelects();
  startVocabGame();
  startGrammarGame();
})();
