import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ToeicWord } from '../../../core/models/learning.models';

@Component({
  selector: 'app-summary-modal',
  standalone: true,
  template: `
    @if (open) {
      <div class="modal-backdrop" role="presentation" (click)="close.emit()">
        <div class="modal-card" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">Hoàn thành ván!</span>
              <h2>{{ accuracy >= 80 ? 'Tuyệt vời! 🎉' : 'Hoàn thành tốt! 👏' }}</h2>
            </div>
            <button type="button" class="modal-close" aria-label="Đóng" (click)="close.emit()">✕</button>
          </div>

          <div class="modal-stats">
            <div class="m-stat">
              <span>Tổng điểm</span>
              <strong>{{ score }}</strong>
            </div>
            <div class="m-stat">
              <span>Thời gian</span>
              <strong>{{ formattedTime }}</strong>
            </div>
            <div class="m-stat">
              <span>Chính xác</span>
              <strong>{{ accuracy }}%</strong>
            </div>
            <div class="m-stat">
              <span>Combo tối đa</span>
              <strong>x{{ maxCombo }}</strong>
            </div>
          </div>

          <div class="modal-review">
            <h3>Từ vựng trong ván này ({{ words.length }})</h3>
            <div class="review-list">
              @for (w of words; track w.id) {
                <div class="review-item" [class.mistake]="mistakeIds.has(w.id)">
                  <div>
                    <strong>{{ w.en }}</strong> <span class="phonetic">{{ w.phonetic }}</span>
                    <div class="vi-text">{{ w.vi }}</div>
                  </div>
                  <button type="button" class="speak-mini" (click)="speak.emit(w.en)">🔊</button>
                </div>
              }
            </div>
          </div>

          <div class="modal-actions">
            @if (mistakeIds.size > 0) {
              <button type="button" class="btn-secondary" (click)="retryMistakes.emit()">
                🎯 Ôn lại từ sai ({{ mistakeIds.size }})
              </button>
            }
            <button type="button" class="btn-primary" (click)="newGame.emit()">
              ↻ Chơi ván mới
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.52);
      display: grid;
      place-items: center;
      padding: 16px;
      z-index: 1000;
    }

    .modal-card {
      width: 100%;
      max-width: 560px;
      max-height: 90vh;
      overflow-y: auto;
      background: var(--surface);
      border-radius: var(--radius-lg);
      padding: 22px;
      box-shadow: var(--shadow-md);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 16px;

      h2 {
        margin: 4px 0 0;
        font-size: 1.35rem;
      }
    }

    .modal-eyebrow {
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--primary);
      text-transform: uppercase;
    }

    .modal-close {
      border: none;
      background: var(--surface-muted);
      width: 34px;
      height: 34px;
      border-radius: 50%;
      cursor: pointer;
      font-size: 1rem;
    }

    .modal-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 10px;
      margin-bottom: 18px;

      @media (max-width: 520px) {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    .m-stat {
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px;
      text-align: center;

      span {
        display: block;
        font-size: 0.75rem;
        color: var(--text-muted);
      }

      strong {
        font-size: 1.15rem;
      }
    }

    .modal-review h3 {
      font-size: 0.95rem;
      margin: 0 0 10px;
    }

    .review-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 240px;
      overflow-y: auto;
      margin-bottom: 18px;
    }

    .review-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface-muted);

      &.mistake {
        border-color: #fecaca;
        background: var(--danger-soft);
      }
    }

    .phonetic {
      font-size: 0.8rem;
      color: var(--text-muted);
    }

    .vi-text {
      font-size: 0.85rem;
      color: var(--text-muted);
    }

    .speak-mini {
      border: 1px solid var(--border);
      background: var(--surface);
      border-radius: 8px;
      padding: 5px 8px;
      cursor: pointer;
    }

    .modal-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 10px;
    }
  `]
})
export class SummaryModalComponent {
  @Input() open = false;
  @Input() score = 0;
  @Input() formattedTime = '00:00';
  @Input() accuracy = 100;
  @Input() maxCombo = 1;
  @Input() words: ToeicWord[] = [];
  @Input() mistakeIds: Set<string> = new Set();

  @Output() close = new EventEmitter<void>();
  @Output() newGame = new EventEmitter<void>();
  @Output() retryMistakes = new EventEmitter<void>();
  @Output() speak = new EventEmitter<string>();
}
