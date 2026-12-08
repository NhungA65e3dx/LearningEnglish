import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { G11QuizItem, G11Unit } from '../../../../core/models/learning.models';
import { AudioService } from '../../../../core/services/audio.service';

@Component({
  selector: 'app-g11-grammar-quiz',
  standalone: true,
  template: `
    @if (currentItem(); as item) {
      <div class="sentence-builder-card">
        <div class="typing-meta-row">
          <span class="level-tag">
            {{ unitMap.get(item.unit)?.icon || '📘' }}
            {{ unitMap.get(item.unit)?.short || 'Lớp 11' }}:
            {{ unitMap.get(item.unit)?.grammarLabel || 'Ngữ pháp Lớp 11' }}
          </span>
          <strong>Câu {{ index() + 1 }} / {{ questions().length }}</strong>
        </div>

        <div class="quiz-sentence">{{ item.sentence }}</div>

        <div class="quiz-options">
          @for (opt of item.options; track opt) {
            <button
              type="button"
              class="quiz-opt-btn"
              [class.correct]="answered() && opt === item.answer"
              [class.wrong]="answered() && selectedOption() === opt && opt !== item.answer"
              [disabled]="answered()"
              (click)="choose(opt)"
            >
              {{ opt }}
            </button>
          }
        </div>

        @if (answered()) {
          <div class="typing-feedback" [class.ok]="selectedOption() === item.answer" [class.err]="selectedOption() !== item.answer">
            @if (selectedOption() === item.answer) {
              <strong>✓ Chính xác! +80 điểm</strong><br />
            } @else {
              <strong>✕ Chưa đúng!</strong> Đáp án: <strong>{{ item.answer }}</strong><br />
            }
            {{ item.explain }}
          </div>

          <div class="typing-actions">
            <button type="button" class="btn-primary next-btn" (click)="next()">
              {{ index() + 1 < questions().length ? 'Câu tiếp theo →' : 'Chơi lại từ đầu ↻' }}
            </button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .sentence-builder-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .typing-meta-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      align-items: center;
    }

    .quiz-sentence {
      font-size: 1.15rem;
      font-weight: 700;
      line-height: 1.5;
    }

    .quiz-options {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;

      @media (max-width: 560px) {
        grid-template-columns: 1fr;
      }
    }

    .quiz-opt-btn {
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      border: 1.5px solid var(--border);
      background: var(--surface-muted);
      font-weight: 600;
      font-size: 0.96rem;
      text-align: left;
      cursor: pointer;

      &:hover:not(:disabled) {
        border-color: var(--primary);
        background: var(--primary-soft);
      }

      &.correct {
        border-color: var(--success);
        background: var(--success-soft);
        color: #166534;
      }

      &.wrong {
        border-color: var(--danger);
        background: var(--danger-soft);
        color: #991b1b;
      }
    }

    .typing-actions {
      display: flex;

      .next-btn {
        margin-left: auto;
      }
    }

    .typing-feedback {
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 0.92rem;

      &.ok {
        background: var(--success-soft);
        border: 1px solid #bbf7d0;
      }

      &.err {
        background: var(--danger-soft);
        border: 1px solid #fecaca;
      }
    }
  `]
})
export class G11GrammarQuizComponent implements OnChanges {
  private readonly audio = inject(AudioService);

  @Input() pool: G11QuizItem[] = [];
  @Input() unitMap = new Map<string, G11Unit>();
  @Input() restartSignal = 0;
  @Output() scoreEarned = new EventEmitter<number>();
  @Output() activeUnitChange = new EventEmitter<string>();

  readonly questions = signal<G11QuizItem[]>([]);
  readonly index = signal(0);
  readonly answered = signal(false);
  readonly selectedOption = signal<string | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['pool'] || changes['restartSignal']) {
      if (this.pool.length > 0) this.startRound();
    }
  }

  currentItem(): G11QuizItem | undefined {
    return this.questions()[this.index()];
  }

  startRound(): void {
    const copy = [...this.pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    this.questions.set(copy);
    this.index.set(0);
    this.setupQuestion();
  }

  choose(opt: string): void {
    const item = this.currentItem();
    if (!item || this.answered()) return;

    this.answered.set(true);
    this.selectedOption.set(opt);

    if (opt === item.answer) {
      this.scoreEarned.emit(80);
      this.audio.playSfx('match');
    } else {
      this.audio.playSfx('error');
    }
  }

  next(): void {
    if (this.index() + 1 < this.questions().length) {
      this.index.update((i) => i + 1);
      this.setupQuestion();
    } else {
      this.startRound();
    }
  }

  private setupQuestion(): void {
    const item = this.currentItem();
    if (!item) return;
    this.activeUnitChange.emit(item.unit);
    this.answered.set(false);
    this.selectedOption.set(null);
  }
}
