import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  BannerKind,
  FlipCardData,
  ToeicGameMode,
  ToeicTopic,
  ToeicWord
} from '../../core/models/learning.models';
import { ApiService } from '../../core/services/api.service';
import { AudioService } from '../../core/services/audio.service';
import { ProgressService } from '../../core/services/progress.service';
import { ContextBannerComponent } from '../../shared/components/context-banner/context-banner.component';
import { SummaryModalComponent } from '../../shared/components/summary-modal/summary-modal.component';
import { ColumnMatchBoardComponent } from './components/column-match-board/column-match-board.component';
import { GameControlsComponent } from './components/game-controls/game-controls.component';
import { HudBarComponent } from './components/hud-bar/hud-bar.component';
import { MemoryMatchBoardComponent } from './components/memory-match-board/memory-match-board.component';

@Component({
  selector: 'app-toeic-play-page',
  standalone: true,
  imports: [
    GameControlsComponent,
    HudBarComponent,
    ContextBannerComponent,
    ColumnMatchBoardComponent,
    MemoryMatchBoardComponent,
    SummaryModalComponent
  ],
  template: `
    <app-game-controls
      [mode]="mode()"
      [topic]="topic()"
      [level]="level()"
      [pairCount]="pairCount()"
      [topics]="topics()"
      [autoSpeech]="audio.autoSpeech()"
      [sfxEnabled]="audio.sfxEnabled()"
      (modeChange)="onModeChange($event)"
      (topicChange)="topic.set($event); startNewRound()"
      (levelChange)="level.set($event); startNewRound()"
      (pairCountChange)="pairCount.set($event); startNewRound()"
      (toggleSpeech)="audio.toggleAutoSpeech()"
      (toggleSfx)="audio.toggleSfx()"
      (newGame)="startNewRound()"
    />

    <app-hud-bar
      [score]="score()"
      [combo]="combo()"
      [accuracy]="accuracy()"
      [formattedTime]="formatTime(elapsedSeconds())"
      [matchedCount]="matchedIds().size"
      [totalPairs]="roundWords().length"
    />

    <app-context-banner
      [kind]="bannerKind()"
      [badge]="bannerBadge()"
      [htmlContent]="bannerHtml()"
    />

    @if (mode() === 'column') {
      <app-column-match-board
        [englishCards]="englishCards()"
        [vietnameseCards]="vietnameseCards()"
        [matchedIds]="matchedIds()"
        [selectedEnId]="selectedEnId()"
        [selectedViId]="selectedViId()"
        [wrongEnId]="wrongEnId()"
        [wrongViId]="wrongViId()"
        (selectEn)="handleSelectEn($event)"
        (selectVi)="handleSelectVi($event)"
      />
    } @else {
      <app-memory-match-board
        [cards]="memoryCards()"
        (cardClick)="handleMemoryCardClick($event)"
      />
    }

    <app-summary-modal
      [open]="summaryOpen()"
      [score]="score()"
      [formattedTime]="formatTime(elapsedSeconds())"
      [accuracy]="accuracy()"
      [maxCombo]="maxCombo()"
      [words]="roundWords()"
      [mistakeIds]="roundMistakes()"
      (close)="summaryOpen.set(false)"
      (newGame)="startNewRound()"
      (retryMistakes)="retryMistakeWords()"
      (speak)="audio.speakWord($event)"
    />
  `
})
export class ToeicPlayPageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  readonly audio = inject(AudioService);
  readonly progress = inject(ProgressService);

  readonly topics = signal<ToeicTopic[]>([]);
  readonly allWords = signal<ToeicWord[]>([]);

  readonly mode = signal<ToeicGameMode>('column');
  readonly topic = signal('all');
  readonly level = signal('all');
  readonly pairCount = signal(8);

  readonly roundWords = signal<ToeicWord[]>([]);
  readonly englishCards = signal<ToeicWord[]>([]);
  readonly vietnameseCards = signal<ToeicWord[]>([]);
  readonly memoryCards = signal<FlipCardData[]>([]);

  readonly matchedIds = signal<Set<string>>(new Set());
  readonly roundMistakes = signal<Set<string>>(new Set());

  readonly score = signal(0);
  readonly combo = signal(1);
  readonly maxCombo = signal(1);
  readonly attempts = signal(0);
  readonly correctAttempts = signal(0);
  readonly elapsedSeconds = signal(0);

  readonly selectedEnId = signal<string | null>(null);
  readonly selectedViId = signal<string | null>(null);
  readonly wrongEnId = signal<string | null>(null);
  readonly wrongViId = signal<string | null>(null);

  readonly bannerKind = signal<BannerKind>('default');
  readonly bannerBadge = signal('💡 Mẹo học nhanh');
  readonly bannerHtml = signal('Chọn một thẻ <strong>Tiếng Anh</strong> và một thẻ <strong>Tiếng Việt</strong> tương ứng để ghép cặp.');
  readonly summaryOpen = signal(false);

  private timerId: ReturnType<typeof setInterval> | null = null;
  private timerStarted = false;
  private boardLocked = false;
  private flippedQueue: FlipCardData[] = [];

  ngOnInit(): void {
    this.api.getToeicTopics().subscribe((t) => this.topics.set(t));
    this.api.getToeicWords().subscribe((words) => {
      this.allWords.set(words);
      this.progress.totalToeicWords.set(words.length);

      const practiceWeak = this.route.snapshot.queryParamMap.get('weak') === '1';
      if (practiceWeak && this.progress.weakIds().size > 0) {
        const weakWords = words.filter((w) => this.progress.weakIds().has(w.id));
        if (weakWords.length > 0) {
          this.startNewRound(weakWords);
          return;
        }
      }
      this.startNewRound();
    });
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  accuracy(): number {
    if (this.attempts() === 0) return 100;
    return Math.round((this.correctAttempts() / this.attempts()) * 100);
  }

  onModeChange(newMode: ToeicGameMode): void {
    this.mode.set(newMode);
    this.startNewRound();
  }

  startNewRound(customWords?: ToeicWord[]): void {
    this.stopTimer();
    this.summaryOpen.set(false);
    this.boardLocked = false;
    this.flippedQueue = [];

    const all = this.allWords();
    if (all.length === 0) return;

    let pool = customWords && customWords.length > 0
      ? customWords
      : all.filter((w) =>
          (this.topic() === 'all' || w.topic === this.topic()) &&
          (this.level() === 'all' || w.level === this.level())
        );

    if (pool.length === 0) pool = all;

    const count = customWords
      ? Math.min(customWords.length, 12)
      : Math.min(this.pairCount(), pool.length);

    const selected = this.shuffle(pool).slice(0, count);
    this.roundWords.set(selected);
    this.matchedIds.set(new Set());
    this.roundMistakes.set(new Set());
    this.score.set(0);
    this.combo.set(1);
    this.maxCombo.set(1);
    this.attempts.set(0);
    this.correctAttempts.set(0);
    this.elapsedSeconds.set(0);
    this.timerStarted = false;
    this.selectedEnId.set(null);
    this.selectedViId.set(null);
    this.wrongEnId.set(null);
    this.wrongViId.set(null);

    if (this.mode() === 'column') {
      this.englishCards.set(this.shuffle(selected));
      this.vietnameseCards.set(this.shuffle(selected));
      this.bannerKind.set('default');
      this.bannerBadge.set('💡 Mẹo học nhanh');
      this.bannerHtml.set('Chọn một thẻ <strong>Tiếng Anh</strong> và một thẻ <strong>Tiếng Việt</strong> tương ứng để ghép cặp.');
    } else {
      const deck: FlipCardData[] = [];
      for (const w of selected) {
        deck.push({
          uid: `${w.id}-en`,
          id: w.id,
          lang: 'en',
          mainText: w.en,
          subText: `${w.pos} ${w.phonetic}`,
          backLabel: 'TOEIC',
          flipped: false,
          matched: false,
          wrong: false
        });
        deck.push({
          uid: `${w.id}-vi`,
          id: w.id,
          lang: 'vi',
          mainText: w.vi,
          backLabel: 'TOEIC',
          flipped: false,
          matched: false,
          wrong: false
        });
      }
      this.memoryCards.set(this.shuffle(deck));
      this.bannerKind.set('default');
      this.bannerBadge.set('🃏 Chế độ lật thẻ');
      this.bannerHtml.set('Lật 2 thẻ bất kỳ để tìm cặp <strong>Anh – Việt</strong> khớp nhau.');
    }
  }

  handleSelectEn(word: ToeicWord): void {
    if (this.boardLocked || this.matchedIds().has(word.id)) return;
    this.startTimerIfNeeded();
    if (this.audio.autoSpeech()) this.audio.speakWord(word.en);
    this.selectedEnId.set(word.id);
    this.checkColumnPair();
  }

  handleSelectVi(word: ToeicWord): void {
    if (this.boardLocked || this.matchedIds().has(word.id)) return;
    this.startTimerIfNeeded();
    this.selectedViId.set(word.id);
    this.checkColumnPair();
  }

  private checkColumnPair(): void {
    const enId = this.selectedEnId();
    const viId = this.selectedViId();
    if (!enId || !viId) return;

    this.attempts.update((a) => a + 1);
    if (enId === viId) {
      this.handleMatchSuccess(enId);
      this.selectedEnId.set(null);
      this.selectedViId.set(null);
    } else {
      this.boardLocked = true;
      this.combo.set(1);
      this.markMistake(enId);
      this.markMistake(viId);
      this.wrongEnId.set(enId);
      this.wrongViId.set(viId);
      this.audio.playSfx('error');
      this.bannerKind.set('error');
      this.bannerBadge.set('✕ Chưa khớp');
      this.bannerHtml.set('Hai thẻ vừa chọn chưa đúng nghĩa. Thử lại nhé!');

      setTimeout(() => {
        this.wrongEnId.set(null);
        this.wrongViId.set(null);
        this.selectedEnId.set(null);
        this.selectedViId.set(null);
        this.boardLocked = false;
      }, 550);
    }
  }

  handleMemoryCardClick(card: FlipCardData): void {
    if (this.boardLocked || card.matched || card.flipped) return;
    this.startTimerIfNeeded();

    card.flipped = true;
    if (card.lang === 'en' && this.audio.autoSpeech()) {
      this.audio.speakWord(card.mainText);
    }

    this.flippedQueue.push(card);
    if (this.flippedQueue.length < 2) return;

    this.attempts.update((a) => a + 1);
    const [first, second] = this.flippedQueue;

    if (first.id === second.id) {
      first.matched = true;
      second.matched = true;
      this.flippedQueue = [];
      this.handleMatchSuccess(first.id);
    } else {
      this.boardLocked = true;
      this.combo.set(1);
      this.markMistake(first.id);
      this.markMistake(second.id);
      first.wrong = true;
      second.wrong = true;
      this.audio.playSfx('error');
      this.bannerKind.set('error');
      this.bannerBadge.set('✕ Chưa khớp');
      this.bannerHtml.set('Hai thẻ chưa khớp nhau. Hãy ghi nhớ vị trí để lật lại nhé!');

      setTimeout(() => {
        first.flipped = false;
        second.flipped = false;
        first.wrong = false;
        second.wrong = false;
        this.flippedQueue = [];
        this.boardLocked = false;
      }, 700);
    }
  }

  private handleMatchSuccess(wordId: string): void {
    const nextMatched = new Set(this.matchedIds());
    nextMatched.add(wordId);
    this.matchedIds.set(nextMatched);

    this.correctAttempts.update((c) => c + 1);
    const points = 100 * this.combo();
    this.score.update((s) => s + points);
    this.combo.update((c) => c + 1);
    if (this.combo() > this.maxCombo()) {
      this.maxCombo.set(this.combo());
    }

    this.audio.playSfx('match');
    const word = this.roundWords().find((w) => w.id === wordId);
    if (word) {
      this.bannerKind.set('success');
      this.bannerBadge.set(`✓ Chính xác (+${points})`);
      this.bannerHtml.set(`<strong>${word.en}</strong> = ${word.vi} — <em>"${word.example}"</em>`);
    }

    if (nextMatched.size === this.roundWords().length) {
      this.finishRound();
    }
  }

  private finishRound(): void {
    this.stopTimer();
    this.audio.playSfx('win');
    this.summaryOpen.set(true);

    const masteredThisRound = this.roundWords()
      .map((w) => w.id)
      .filter((id) => !this.roundMistakes().has(id));

    this.progress.recordRoundResult({
      gameMode: this.mode(),
      score: this.score(),
      accuracyPercent: this.accuracy(),
      maxCombo: this.maxCombo(),
      durationSeconds: this.elapsedSeconds(),
      masteredWordIds: masteredThisRound,
      mistakeWordIds: Array.from(this.roundMistakes())
    });
  }

  retryMistakeWords(): void {
    const mistakes = this.roundWords().filter((w) => this.roundMistakes().has(w.id));
    if (mistakes.length > 0) {
      this.startNewRound(mistakes);
    }
  }

  private markMistake(wordId: string): void {
    const next = new Set(this.roundMistakes());
    next.add(wordId);
    this.roundMistakes.set(next);
  }

  private startTimerIfNeeded(): void {
    if (this.timerStarted) return;
    this.timerStarted = true;
    this.timerId = setInterval(() => {
      this.elapsedSeconds.update((s) => s + 1);
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  private shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}
