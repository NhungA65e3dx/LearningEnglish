import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ProgressService } from '../../../core/services/progress.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <div class="brand">
        <div class="brand-logo" aria-hidden="true">TM</div>
        <div class="brand-text">
          <h1>TOEIC Match</h1>
          <p>Ghép thẻ Anh – Việt &amp; Tiếng Anh Lớp 11</p>
        </div>
      </div>

      <nav class="nav-tabs" aria-label="Chế độ xem">
        <a class="nav-tab" routerLink="/play" routerLinkActive="active">
          <span>🎮</span> TOEIC Match
        </a>
        <a class="nav-tab" routerLink="/vocab" routerLinkActive="active">
          <span>📚</span> Kho TOEIC
        </a>
        <a class="nav-tab" routerLink="/grade11" routerLinkActive="active">
          <span>🎓</span> Lớp 11
        </a>
      </nav>

      <div class="header-stats">
        <div class="stat-pill" title="Số từ bạn đã ghép đúng ít nhất 1 lần">
          <span class="stat-dot mastered"></span>
          <span>Đã thuộc: <strong>{{ progress.masteredCount() }}</strong>/{{ progress.totalToeicWords() }}</span>
        </div>
        <div class="stat-pill" title="Điểm cao nhất của bạn">
          <span>🏆</span>
          <span>Kỷ lục: <strong>{{ progress.bestScore() }}</strong></span>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 12px 18px;
      box-shadow: var(--shadow-sm);
      margin-bottom: 18px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-logo {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      color: #fff;
      font-weight: 800;
      font-size: 1.05rem;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }

    .brand-text h1 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 800;
      line-height: 1.2;
    }

    .brand-text p {
      margin: 0;
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    .nav-tabs {
      display: flex;
      gap: 6px;
      background: var(--surface-muted);
      padding: 4px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
    }

    .nav-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: var(--radius-sm);
      font-weight: 600;
      font-size: 0.9rem;
      color: var(--text-muted);
      text-decoration: none;
      transition: all 0.16s ease;
      white-space: nowrap;

      &.active {
        background: var(--surface);
        color: var(--primary);
        box-shadow: var(--shadow-sm);
      }

      &:hover:not(.active) {
        color: var(--text);
      }
    }

    .header-stats {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .stat-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--surface-muted);
      border: 1px solid var(--border);
      font-size: 0.85rem;
    }

    .stat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--success);
    }

    @media (max-width: 900px) {
      .topbar {
        flex-direction: column;
        align-items: stretch;
      }

      .nav-tabs {
        width: 100%;
        justify-content: space-between;
      }

      .nav-tab {
        flex: 1;
        justify-content: center;
        padding: 8px 8px;
        font-size: 0.84rem;
      }

      .header-stats {
        justify-content: space-between;
      }
    }
  `]
})
export class HeaderComponent {
  readonly progress = inject(ProgressService);
}
