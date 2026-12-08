import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ToeicTopic, ToeicWord } from '../../../../core/models/learning.models';

@Component({
  selector: 'app-vocab-card',
  standalone: true,
  template: `
    <article class="vocab-card" [class.mastered]="isMastered" [class.weak]="isWeak">
      <div class="card-top">
        <div>
          <h3 class="word-en">{{ word.en }}</h3>
          <div class="word-meta">
            <span class="pos-tag">{{ word.pos }}</span>
            <span class="phonetic">{{ word.phonetic }}</span>
          </div>
        </div>
        <button type="button" class="speak-btn" title="Nghe phát âm" (click)="speak.emit(word.en)">
          🔊
        </button>
      </div>

      <p class="word-vi">{{ word.vi }}</p>

      <div class="example-box">
        <p class="ex-en">"{{ word.example }}"</p>
        <p class="ex-vi">{{ word.exampleVi }}</p>
      </div>

      <div class="card-footer">
        <span class="level-tag">{{ topic?.icon }} {{ topic?.label || word.topic }} • {{ word.level }}</span>
        @if (isMastered) {
          <span class="status-badge ok">✓ Đã thuộc</span>
        } @else if (isWeak) {
          <span class="status-badge weak">⚠ Hay sai</span>
        } @else {
          <span class="status-badge">Chưa học</span>
        }
      </div>
    </article>
  `,
  styles: [`
    .vocab-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: var(--shadow-sm);

      &.mastered {
        border-color: #bbf7d0;
      }

      &.weak {
        border-color: #fecaca;
      }
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
    }

    .word-en {
      margin: 0 0 4px;
      font-size: 1.15rem;
      font-weight: 800;
    }

    .word-meta {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .phonetic {
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .speak-btn {
      border: 1px solid var(--border);
      background: var(--surface-muted);
      border-radius: var(--radius-sm);
      padding: 6px 10px;
      cursor: pointer;
    }

    .word-vi {
      margin: 0;
      font-weight: 600;
      color: var(--primary);
    }

    .example-box {
      background: var(--surface-muted);
      border-radius: var(--radius-sm);
      padding: 10px;
      font-size: 0.86rem;

      p {
        margin: 0;
      }

      .ex-en {
        font-style: italic;
        margin-bottom: 4px;
      }

      .ex-vi {
        color: var(--text-muted);
      }
    }

    .card-footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-top: auto;
    }

    .status-badge {
      font-size: 0.76rem;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      background: #f1f5f9;
      color: var(--text-muted);

      &.ok {
        background: var(--success-soft);
        color: var(--success);
      }

      &.weak {
        background: var(--danger-soft);
        color: var(--danger);
      }
    }
  `]
})
export class VocabCardComponent {
  @Input({ required: true }) word!: ToeicWord;
  @Input() topic?: ToeicTopic;
  @Input() isMastered = false;
  @Input() isWeak = false;
  @Output() speak = new EventEmitter<string>();
}
