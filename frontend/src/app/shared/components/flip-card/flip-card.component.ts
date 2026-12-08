import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FlipCardData } from '../../../core/models/learning.models';

@Component({
  selector: 'app-flip-card',
  standalone: true,
  template: `
    <button
      type="button"
      class="flip-card"
      [class.flipped]="card.flipped || card.matched"
      [class.matched]="card.matched"
      [class.wrong]="card.wrong"
      [disabled]="card.matched"
      (click)="cardClick.emit(card)"
    >
      <div class="flip-card-inner">
        <div class="flip-face flip-back">
          <span class="back-badge">{{ card.backLabel }}</span>
        </div>
        <div class="flip-face flip-front" [class.lang-en]="card.lang === 'en'" [class.lang-vi]="card.lang === 'vi'">
          <span class="flip-lang-pill">{{ card.lang === 'en' ? '🇺🇸 English' : '🇻🇳 Tiếng Việt' }}</span>
          <span class="flip-main-text">{{ card.mainText }}</span>
          @if (card.subText) {
            <span class="flip-sub-text">{{ card.subText }}</span>
          }
        </div>
      </div>
    </button>
  `,
  styles: [`
    .flip-card {
      width: 100%;
      min-height: 126px;
      perspective: 900px;
      border: none;
      background: transparent;
      padding: 0;
      cursor: pointer;

      &:disabled {
        cursor: default;
      }

      @media (max-width: 600px) {
        min-height: 106px;
      }
    }

    .flip-card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      min-height: inherit;
      transform-style: preserve-3d;
      transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .flip-card.flipped .flip-card-inner {
      transform: rotateY(180deg);
    }

    .flip-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      border-radius: var(--radius-md);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 10px;
      text-align: center;
      border: 1.5px solid var(--border);
      box-shadow: var(--shadow-sm);
    }

    .flip-back {
      background: linear-gradient(135deg, #1e3a8a, #2563eb);
      color: #fff;
      border-color: transparent;
    }

    .back-badge {
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
    }

    .flip-front {
      background: var(--surface);
      transform: rotateY(180deg);
      gap: 4px;

      &.lang-en {
        border-color: #bfdbfe;
      }

      &.lang-vi {
        border-color: #fde68a;
      }
    }

    .flip-card.matched .flip-front {
      background: var(--success-soft);
      border-color: var(--success);
    }

    .flip-card.wrong .flip-front {
      background: var(--danger-soft);
      border-color: var(--danger);
    }

    .flip-lang-pill {
      font-size: 0.68rem;
      font-weight: 700;
      color: var(--text-muted);
    }

    .flip-main-text {
      font-weight: 700;
      font-size: 0.96rem;
      color: var(--text);
      word-break: break-word;

      @media (max-width: 600px) {
        font-size: 0.85rem;
      }
    }

    .flip-sub-text {
      font-size: 0.74rem;
      color: var(--text-muted);
    }
  `]
})
export class FlipCardComponent {
  @Input({ required: true }) card!: FlipCardData;
  @Output() cardClick = new EventEmitter<FlipCardData>();
}
