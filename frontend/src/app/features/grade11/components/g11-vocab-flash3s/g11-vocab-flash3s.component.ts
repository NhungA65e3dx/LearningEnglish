import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, inject, signal } from '@angular/core';
import { BannerKind, FlipCardData, G11Vocab } from '../../../../core/models/learning.models';
import { AudioService } from '../../../../core/services/audio.service';
import { ContextBannerComponent } from '../../../../shared/components/context-banner/context-banner.component';
import { FlipCardComponent } from '../../../../shared/components/flip-card/flip-card.component';

@Component({
  selector: 'app-g11-vocab-flash3s',
  standalone: true,
  imports: [ContextBannerComponent, FlipCardComponent],
  template: `
    <app-context-banner [kind]="bannerKind()" [badge]="bannerBadge()" [htmlContent]="bannerHtml()" />

    @if (countdownActive()) {
      <div class="countdown-bar-wrap">
        <span class="countdown-label">👀 Ghi nhớ: {{ secondsLeft().toFixed(1) }}s</span>
        <div class="countdown-track">
          <div class="countdown-fill" [style.width.%]="percentLeft()"></div>
        </div>
      </div>
    }

    <div class="memory-grid">
      @for (card of cards(); track card.uid) {
        <app-flip-card [card]="card" (cardClick)="handleCardClick($event)" />
      }
    </div>
  `,
  styles: [`
    .countdown-bar-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px 14px;
    }

    .countdown-label {
      font-weight: 700;
      font-size: 0.9rem;
      white-space: nowrap;
    }

    .countdown-track {
      flex: 1;
      height: 10px;
      background: var(--surface-muted);
      border-radius: 999px;
      overflow: hidden;
    }

    .countdown-fill {
      height: 100%;
      background: linear-gradient(90deg, #f59e0b, #ef4444);
      transition: width 0.08s linear;
    }

    .memory-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;

      @media (max-width: 767px) {
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
      }

      @media (max-width: 480px) {
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
      }
    }
  `]
})
export class G11VocabFlash3sComponent implements OnChanges, OnDestroy {
  private readonly audio = inject(AudioService);

  @Input() pool: G11Vocab[] = [];
  @Input() level = 'all';
  @Input() restartSignal = 0;
  @Output() scoreEarned = new EventEmitter<number>();

  readonly cards = signal<FlipCardData[]>([]);
  readonly countdownActive = signal(false);
  readonly secondsLeft = signal(3);
  readonly percentLeft = signal(100);

  readonly bannerKind = signal<BannerKind>('default');
  readonly bannerBadge = signal('⏱️ Ghi nhớ 3 giây');
  readonly bannerHtml = signal('Quan sát kỹ <strong>8 cặp từ</strong> trước khi thẻ úp xuống!');

  private locked = false;
  private matchedCount = 0;
  private flippedQueue: FlipCardData[] = [];
  private currentWords: G11Vocab[] = [];
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['pool'] || changes['restartSignal'] || changes['level']) {
      if (this.pool.length > 0) this.startRound();
    }
  }

  ngOnDestroy(): void {
    this.clearTimers();
  }

  startRound(): void {
    this.clearTimers();
    this.flippedQueue = [];
    this.matchedCount = 0;
    this.locked = true;

    const peekSeconds = this.level === 'basic' ? 5 : 3;
    this.currentWords = this.shuffle(this.pool).slice(0, 8);

    const deck: FlipCardData[] = [];
    for (const w of this.currentWords) {
      deck.push({
        uid: `${w.id}-en`,
        id: w.id,
        lang: 'en',
        mainText: w.en,
        subText: `${w.pos} ${w.phonetic}`,
        backLabel: 'LỚP 11',
        flipped: true,
        matched: false,
        wrong: false
      });
      deck.push({
        uid: `${w.id}-vi`,
        id: w.id,
        lang: 'vi',
        mainText: w.vi,
        backLabel: 'LỚP 11',
        flipped: true,
        matched: false,
        wrong: false
      });
    }

    const shuffled = this.shuffle(deck);
    this.cards.set(shuffled);
    this.countdownActive.set(true);
    this.secondsLeft.set(peekSeconds);
    this.percentLeft.set(100);
    this.bannerKind.set('default');
    this.bannerBadge.set(`⏱️ Ghi nhớ ${peekSeconds} giây`);
    this.bannerHtml.set('Hãy ghi nhớ vị trí <strong>8 cặp từ Lớp 11</strong> trước khi thẻ úp xuống!');

    const startMs = Date.now();
    const totalMs = peekSeconds * 1000;

    this.intervalId = setInterval(() => {
      const leftMs = Math.max(0, totalMs - (Date.now() - startMs));
      this.secondsLeft.set(leftMs / 1000);
      this.percentLeft.set(Math.round((leftMs / totalMs) * 100));
    }, 80);

    this.timerId = setTimeout(() => {
      this.clearTimers();
      for (const c of shuffled) c.flipped = false;
      this.countdownActive.set(false);
      this.locked = false;
      this.bannerBadge.set('🧠 Bắt đầu ghép!');
      this.bannerHtml.set('Tất cả thẻ đã úp xuống. Hãy lật các cặp <strong>Anh – Việt</strong> khớp với nhau!');
    }, totalMs);
  }

  handleCardClick(card: FlipCardData): void {
    if (this.locked || card.matched || card.flipped) return;

    card.flipped = true;
    if (card.lang === 'en') this.audio.speakWord(card.mainText);

    this.flippedQueue.push(card);
    if (this.flippedQueue.length < 2) return;

    const [first, second] = this.flippedQueue;
    if (first.id === second.id) {
      first.matched = true;
      second.matched = true;
      this.flippedQueue = [];
      this.matchedCount += 1;
      this.scoreEarned.emit(100);
      this.audio.playSfx('match');

      const w = this.currentWords.find((x) => x.id === first.id);
      if (this.matchedCount === this.currentWords.length) {
        this.audio.playSfx('win');
        this.bannerKind.set('success');
        this.bannerBadge.set('🎉 Hoàn thành!');
        this.bannerHtml.set('Xuất sắc! Bạn đã ghép đúng cả <strong>8 cặp từ Lớp 11</strong>.');
      } else if (w) {
        this.bannerKind.set('success');
        this.bannerBadge.set(`✓ Khớp (${this.matchedCount}/${this.currentWords.length})`);
        this.bannerHtml.set(`<strong>${w.en}</strong> = ${w.vi} — <em>"${w.example}"</em>`);
      }
    } else {
      this.locked = true;
      first.wrong = true;
      second.wrong = true;
      this.audio.playSfx('error');
      this.bannerKind.set('error');
      this.bannerBadge.set('✕ Chưa khớp');
      this.bannerHtml.set('Hai thẻ vừa chọn chưa đúng cặp. Thử lại nhé!');

      setTimeout(() => {
        first.flipped = false;
        second.flipped = false;
        first.wrong = false;
        second.wrong = false;
        this.flippedQueue = [];
        this.locked = false;
      }, 700);
    }
  }

  private clearTimers(): void {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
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
