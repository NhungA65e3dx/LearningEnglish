import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { G11ScrambleSentence, G11Unit } from '../../../../core/models/learning.models';
import { AudioService } from '../../../../core/services/audio.service';

interface BankChip {
  text: string;
  origIdx: number;
}

@Component({
  selector: 'app-g11-grammar-scramble',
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

        <div class="builder-vi">🇻🇳 {{ item.vi }}</div>

        <div class="sentence-dropzone" [class.correct]="checked() && isCorrect()" [class.wrong]="checked() && !isCorrect()">
          @if (placedIndices().length === 0) {
            <span class="dropzone-placeholder">Bấm vào các thẻ từ bên dưới theo đúng thứ tự để ghép câu...</span>
          } @else {
            @for (bankIdx of placedIndices(); track $index) {
              <button type="button" class="word-chip placed" (click)="removeChip($index)">
                {{ bank()[bankIdx].text }}
              </button>
            }
          }
        </div>

        <div class="word-bank">
          @for (entry of bank(); track $index) {
            <button
              type="button"
              class="word-chip"
              [class.used]="placedIndices().includes($index)"
              [disabled]="checked() || placedIndices().includes($index)"
              (click)="placeChip($index)"
            >
              {{ entry.text }}
            </button>
          }
        </div>

        <div class="typing-actions">
          <button type="button" class="btn-secondary" [disabled]="checked()" (click)="clearPlaced()">↺ Xóa làm lại</button>
          <button type="button" class="btn-primary" [disabled]="checked()" (click)="check()">✓ Kiểm tra câu</button>
          @if (checked()) {
            <button type="button" class="btn-secondary" (click)="audio.speakWord(item.words.join(' '))">🔊 Nghe câu</button>
            <button type="button" class="btn-primary next-btn" (click)="next()">
              {{ index() + 1 < questions().length ? 'Câu tiếp theo →' : 'Hoàn thành 🎉' }}
            </button>
          }
        </div>

        @if (warningMsg()) {
          <div class="typing-feedback err">{{ warningMsg() }}</div>
        }

        @if (checked()) {
          <div class="typing-feedback" [class.ok]="isCorrect()" [class.err]="!isCorrect()">
            @if (isCorrect()) {
              <strong>✓ Chính xác! +120 điểm</strong><br />
            } @else {
              <strong>✕ Chưa đúng thứ tự!</strong><br />
              Đáp án đúng: <strong>{{ item.words.join(' ') }}</strong><br />
            }
            {{ item.explain }}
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

    .builder-vi {
      font-size: 1.05rem;
      font-weight: 700;
    }

    .sentence-dropzone {
      min-height: 62px;
      padding: 12px;
      border-radius: var(--radius-sm);
      border: 2px dashed #cbd5e1;
      background: var(--surface-muted);
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;

      &.correct {
        border-color: var(--success);
        background: var(--success-soft);
      }

      &.wrong {
        border-color: var(--danger);
        background: var(--danger-soft);
      }
    }

    .dropzone-placeholder {
      color: var(--text-muted);
      font-size: 0.9rem;
    }

    .word-bank {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .word-chip {
      padding: 8px 14px;
      border-radius: 999px;
      border: 1.5px solid var(--border);
      background: var(--surface);
      font-weight: 600;
      font-size: 0.92rem;
      cursor: pointer;

      &.placed {
        background: var(--primary-soft);
        border-color: var(--primary);
        color: var(--primary);
      }

      &.used {
        opacity: 0.35;
        cursor: default;
      }
    }

    .typing-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;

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
export class G11GrammarScrambleComponent implements OnChanges {
  readonly audio = inject(AudioService);

  @Input() pool: G11ScrambleSentence[] = [];
  @Input() unitMap = new Map<string, G11Unit>();
  @Input() restartSignal = 0;
  @Output() scoreEarned = new EventEmitter<number>();
  @Output() activeUnitChange = new EventEmitter<string>();

  readonly questions = signal<G11ScrambleSentence[]>([]);
  readonly index = signal(0);
  readonly bank = signal<BankChip[]>([]);
  readonly placedIndices = signal<number[]>([]);
  readonly checked = signal(false);
  readonly isCorrect = signal(false);
  readonly warningMsg = signal('');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['pool'] || changes['restartSignal']) {
      if (this.pool.length > 0) this.startRound();
    }
  }

  currentItem(): G11ScrambleSentence | undefined {
    return this.questions()[this.index()];
  }

  startRound(): void {
    this.questions.set(this.shuffle(this.pool));
    this.index.set(0);
    this.setupQuestion();
  }

  placeChip(bankIdx: number): void {
    if (this.checked() || this.placedIndices().includes(bankIdx)) return;
    this.warningMsg.set('');
    this.placedIndices.update((arr) => [...arr, bankIdx]);
  }

  removeChip(pos: number): void {
    if (this.checked()) return;
    this.placedIndices.update((arr) => arr.filter((_, i) => i !== pos));
  }

  clearPlaced(): void {
    if (this.checked()) return;
    this.placedIndices.set([]);
    this.warningMsg.set('');
  }

  check(): void {
    const item = this.currentItem();
    if (!item || this.checked()) return;

    if (this.placedIndices().length !== this.bank().length) {
      this.warningMsg.set('Hãy sắp xếp hết tất cả các thẻ từ trước khi kiểm tra nhé!');
      return;
    }

    this.warningMsg.set('');
    this.checked.set(true);
    const built = this.placedIndices().map((bi) => this.bank()[bi].text).join(' ');
    const target = item.words.join(' ');
    const ok = built === target;
    this.isCorrect.set(ok);

    if (ok) {
      this.scoreEarned.emit(120);
      this.audio.playSfx('match');
      this.audio.speakWord(target);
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
    this.bank.set(this.shuffle(item.words.map((w, i) => ({ text: w, origIdx: i }))));
    this.placedIndices.set([]);
    this.checked.set(false);
    this.isCorrect.set(false);
    this.warningMsg.set('');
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
