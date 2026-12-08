import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { G11Unit, G11Vocab } from '../../../../core/models/learning.models';
import { AudioService } from '../../../../core/services/audio.service';

@Component({
  selector: 'app-g11-vocab-typing',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (finished()) {
      <div class="typing-card center">
        <h3>🎉 Hoàn thành bộ {{ questions().length }} từ vựng Lớp 11!</h3>
        <button type="button" class="btn-primary" (click)="startRound()">↻ Chơi lượt mới</button>
      </div>
    } @else {
      @if (currentWord(); as word) {
      <div class="typing-card">
        <div class="typing-meta-row">
          <span>
            {{ unitMap.get(word.unit)?.icon || '📘' }} {{ unitMap.get(word.unit)?.label || 'Lớp 11' }}
            • <span class="pos-tag">{{ word.pos }}</span>
          </span>
          <strong>Câu {{ index() + 1 }} / {{ questions().length }}</strong>
        </div>

        <div class="typing-prompt-vi">{{ word.vi }}</div>

        <div class="typing-hint-line">
          <span>Gợi ý độ dài: <strong>{{ word.en.length }} ký tự</strong></span>
          @if (showHint()) {
            <span>• Gợi ý chữ đầu: <code>{{ maskedHint(word.en) }}</code></span>
          }
        </div>

        <div class="typing-input-row">
          <input
            type="text"
            class="typing-input"
            [class.correct]="checked() && isCorrect()"
            [class.wrong]="checked() && !isCorrect()"
            [disabled]="checked()"
            [(ngModel)]="userInput"
            (keydown.enter)="checked() ? next() : check()"
            placeholder="Nhập từ tiếng Anh..."
            autocomplete="off"
          />
          <button type="button" class="btn-primary" [disabled]="checked()" (click)="check()">Kiểm tra</button>
        </div>

        <div class="typing-actions">
          <button type="button" class="btn-secondary" (click)="showHint.set(true)">💡 Gợi ý chữ đầu</button>
          <button type="button" class="btn-secondary" (click)="audio.speakWord(word.en)">🔊 Nghe phát âm</button>
          @if (checked()) {
            <button type="button" class="btn-primary next-btn" (click)="next()">
              {{ index() + 1 < questions().length ? 'Câu tiếp theo →' : 'Hoàn thành 🎉' }}
            </button>
          }
        </div>

        @if (checked()) {
          <div class="typing-feedback" [class.ok]="isCorrect()" [class.err]="!isCorrect()">
            @if (isCorrect()) {
              <strong>✓ Chính xác! +100 điểm</strong><br />
            } @else {
              <strong>✕ Chưa đúng!</strong> Đáp án đúng là: <strong>{{ word.en }}</strong> {{ word.phonetic }}<br />
            }
            <em>"{{ word.example }}"</em> ({{ word.exampleVi }})
          </div>
        }
      </div>
      }
    }
  `,
  styles: [`
    .typing-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 14px;

      &.center {
        text-align: center;
        align-items: center;
      }
    }

    .typing-meta-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.88rem;
      color: var(--text-muted);
    }

    .typing-prompt-vi {
      font-size: 1.35rem;
      font-weight: 800;
    }

    .typing-hint-line {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 0.88rem;
      color: var(--text-muted);
    }

    .typing-input-row {
      display: flex;
      gap: 10px;

      @media (max-width: 520px) {
        flex-direction: column;
      }
    }

    .typing-input {
      flex: 1;
      padding: 11px 14px;
      border-radius: var(--radius-sm);
      border: 1.5px solid var(--border);
      font-size: 1rem;
      outline: none;

      &.correct {
        border-color: var(--success);
        background: var(--success-soft);
      }

      &.wrong {
        border-color: var(--danger);
        background: var(--danger-soft);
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
export class G11VocabTypingComponent implements OnChanges {
  readonly audio = inject(AudioService);

  @Input() pool: G11Vocab[] = [];
  @Input() unitMap = new Map<string, G11Unit>();
  @Input() restartSignal = 0;
  @Output() scoreEarned = new EventEmitter<number>();

  readonly questions = signal<G11Vocab[]>([]);
  readonly index = signal(0);
  readonly checked = signal(false);
  readonly isCorrect = signal(false);
  readonly showHint = signal(false);
  readonly finished = signal(false);

  userInput = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['pool'] || changes['restartSignal']) {
      if (this.pool.length > 0) this.startRound();
    }
  }

  currentWord(): G11Vocab | undefined {
    return this.questions()[this.index()];
  }

  startRound(): void {
    const copy = [...this.pool];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    this.questions.set(copy.slice(0, 10));
    this.index.set(0);
    this.resetQuestion();
    this.finished.set(false);
  }

  check(): void {
    const word = this.currentWord();
    if (!word || this.checked()) return;

    const val = this.userInput.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!val) return;

    const ok = val === word.en.trim().toLowerCase();
    this.checked.set(true);
    this.isCorrect.set(ok);

    if (ok) {
      this.scoreEarned.emit(100);
      this.audio.playSfx('match');
      this.audio.speakWord(word.en);
    } else {
      this.audio.playSfx('error');
    }
  }

  next(): void {
    if (this.index() + 1 < this.questions().length) {
      this.index.update((i) => i + 1);
      this.resetQuestion();
    } else {
      this.finished.set(true);
    }
  }

  maskedHint(en: string): string {
    return en
      .split(' ')
      .map((part) => (part.length > 1 ? part[0] + ' ' + '_ '.repeat(part.length - 1).trim() : part))
      .join('   ');
  }

  private resetQuestion(): void {
    this.userInput = '';
    this.checked.set(false);
    this.isCorrect.set(false);
    this.showHint.set(false);
  }
}
