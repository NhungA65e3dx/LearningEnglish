import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-hud-bar',
  standalone: true,
  template: `
    <section class="hud-bar" aria-label="Thông số ván chơi">
      <div class="hud-item">
        <span class="hud-label">Điểm</span>
        <strong class="hud-value">{{ score }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Combo</span>
        <strong class="hud-value combo">x{{ combo }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Chính xác</span>
        <strong class="hud-value">{{ accuracy }}%</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Thời gian</span>
        <strong class="hud-value">{{ formattedTime }}</strong>
      </div>
      <div class="hud-progress-wrap">
        <div class="hud-progress-top">
          <span class="hud-label">Tiến độ</span>
          <strong>{{ matchedCount }} / {{ totalPairs }} cặp</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" [style.width.%]="progressPercent"></div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .hud-bar {
      display: grid;
      grid-template-columns: repeat(4, minmax(85px, 1fr)) 2fr;
      gap: 12px;
      align-items: center;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 12px 16px;
      margin-bottom: 16px;
      box-shadow: var(--shadow-sm);

      @media (max-width: 767px) {
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
        padding: 12px;
      }
    }

    .hud-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .hud-label {
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    .hud-value {
      font-size: 1.2rem;
      font-weight: 800;

      &.combo {
        color: var(--primary);
      }
    }

    .hud-progress-wrap {
      @media (max-width: 767px) {
        grid-column: 1 / -1;
      }
    }

    .hud-progress-top {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      margin-bottom: 6px;
    }

    .progress-track {
      height: 10px;
      background: var(--surface-muted);
      border-radius: 999px;
      overflow: hidden;
      border: 1px solid var(--border);
    }

    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #2563eb, #16a34a);
      transition: width 0.25s ease;
    }
  `]
})
export class HudBarComponent {
  @Input() score = 0;
  @Input() combo = 1;
  @Input() accuracy = 100;
  @Input() formattedTime = '00:00';
  @Input() matchedCount = 0;
  @Input() totalPairs = 8;

  get progressPercent(): number {
    return this.totalPairs > 0 ? Math.round((this.matchedCount / this.totalPairs) * 100) : 0;
  }
}
