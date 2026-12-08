import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ToeicWord } from '../../../../core/models/learning.models';

@Component({
  selector: 'app-column-match-board',
  standalone: true,
  template: `
    <div class="column-board">
      <div class="column-panel">
        <div class="col-header">🇺🇸 Tiếng Anh</div>
        <div class="col-list">
          @for (word of englishCards; track word.id) {
            <button
              type="button"
              class="match-card en-card"
              [class.selected]="selectedEnId === word.id"
              [class.matched]="matchedIds.has(word.id)"
              [class.wrong]="wrongEnId === word.id"
              [disabled]="matchedIds.has(word.id)"
              (click)="selectEn.emit(word)"
            >
              <div class="card-main">
                <strong>{{ word.en }}</strong>
                <span class="pos-tag">{{ word.pos }}</span>
              </div>
              <div class="card-sub">{{ word.phonetic }}</div>
            </button>
          }
        </div>
      </div>

      <div class="column-panel">
        <div class="col-header">🇻🇳 Tiếng Việt</div>
        <div class="col-list">
          @for (word of vietnameseCards; track word.id) {
            <button
              type="button"
              class="match-card vi-card"
              [class.selected]="selectedViId === word.id"
              [class.matched]="matchedIds.has(word.id)"
              [class.wrong]="wrongViId === word.id"
              [disabled]="matchedIds.has(word.id)"
              (click)="selectVi.emit(word)"
            >
              <div class="card-main">
                <strong>{{ word.vi }}</strong>
              </div>
              <div class="card-sub">{{ word.level }}</div>
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .column-board {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;

      @media (max-width: 640px) {
        gap: 10px;
      }
    }

    .column-panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 14px;
      box-shadow: var(--shadow-sm);

      @media (max-width: 640px) {
        padding: 10px;
      }
    }

    .col-header {
      font-weight: 800;
      font-size: 0.92rem;
      margin-bottom: 10px;
      color: var(--text-muted);
    }

    .col-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .match-card {
      width: 100%;
      text-align: left;
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      border: 1.5px solid var(--border);
      background: var(--surface-muted);
      cursor: pointer;
      transition: all 0.16s ease;

      &:hover:not(:disabled) {
        border-color: var(--primary);
        background: var(--primary-soft);
      }

      &.selected {
        border-color: var(--primary);
        background: var(--primary-soft);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
      }

      &.matched {
        border-color: var(--success);
        background: var(--success-soft);
        opacity: 0.65;
        cursor: default;
      }

      &.wrong {
        border-color: var(--danger);
        background: var(--danger-soft);
      }

      @media (max-width: 640px) {
        padding: 10px;
      }
    }

    .card-main {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      font-size: 0.98rem;

      @media (max-width: 640px) {
        font-size: 0.88rem;
      }
    }

    .card-sub {
      font-size: 0.78rem;
      color: var(--text-muted);
      margin-top: 2px;
    }
  `]
})
export class ColumnMatchBoardComponent {
  @Input() englishCards: ToeicWord[] = [];
  @Input() vietnameseCards: ToeicWord[] = [];
  @Input() matchedIds: Set<string> = new Set();
  @Input() selectedEnId: string | null = null;
  @Input() selectedViId: string | null = null;
  @Input() wrongEnId: string | null = null;
  @Input() wrongViId: string | null = null;

  @Output() selectEn = new EventEmitter<ToeicWord>();
  @Output() selectVi = new EventEmitter<ToeicWord>();
}
