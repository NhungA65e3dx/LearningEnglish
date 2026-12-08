import { Component, Input } from '@angular/core';
import { BannerKind } from '../../../core/models/learning.models';

@Component({
  selector: 'app-context-banner',
  standalone: true,
  template: `
    <section class="context-banner" [class]="kind" aria-live="polite">
      <div class="context-badge">{{ badge }}</div>
      <div class="context-content" [innerHTML]="htmlContent"></div>
    </section>
  `,
  styles: [`
    .context-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 14px;
      padding: 12px 16px;
      border-radius: var(--radius-md);
      background: var(--primary-soft);
      border: 1px solid #bfdbfe;
      margin-bottom: 16px;
      transition: background 0.2s ease, border-color 0.2s ease;

      &.success {
        background: var(--success-soft);
        border-color: #bbf7d0;

        .context-badge {
          background: var(--success);
        }
      }

      &.error {
        background: var(--danger-soft);
        border-color: #fecaca;

        .context-badge {
          background: var(--danger);
        }
      }
    }

    .context-badge {
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--primary);
      color: #fff;
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
    }

    .context-content {
      font-size: 0.92rem;
      color: var(--text);
      flex: 1 1 240px;
    }
  `]
})
export class ContextBannerComponent {
  @Input() kind: BannerKind = 'default';
  @Input() badge = '💡 Mẹo học nhanh';
  @Input() htmlContent = '';
}
