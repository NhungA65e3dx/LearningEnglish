import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToeicGameMode, ToeicTopic } from '../../../../core/models/learning.models';

@Component({
  selector: 'app-game-controls',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="controls-card" aria-label="Cài đặt ván chơi">
      <div class="control-group">
        <label>Chế độ chơi</label>
        <div class="segmented" role="group" aria-label="Chế độ chơi">
          <button
            type="button"
            class="seg-btn"
            [class.active]="mode === 'column'"
            (click)="modeChange.emit('column')"
          >
            Ghép cột
          </button>
          <button
            type="button"
            class="seg-btn"
            [class.active]="mode === 'memory'"
            (click)="modeChange.emit('memory')"
          >
            Lật thẻ
          </button>
        </div>
      </div>

      <div class="control-group">
        <label for="select-topic">Chủ đề TOEIC</label>
        <select id="select-topic" [ngModel]="topic" (ngModelChange)="topicChange.emit($event)">
          <option value="all">Tất cả chủ đề</option>
          @for (t of topics; track t.key) {
            <option [value]="t.key">{{ t.icon }} {{ t.label }}</option>
          }
        </select>
      </div>

      <div class="control-group">
        <label for="select-level">Mục tiêu điểm</label>
        <select id="select-level" [ngModel]="level" (ngModelChange)="levelChange.emit($event)">
          <option value="all">Mọi trình độ</option>
          <option value="450+">450+ (Cơ bản)</option>
          <option value="600+">600+ (Trung cấp)</option>
          <option value="750+">750+ (Nâng cao)</option>
        </select>
      </div>

      <div class="control-group">
        <label for="select-pairs">Số cặp thẻ</label>
        <select id="select-pairs" [ngModel]="pairCount" (ngModelChange)="pairCountChange.emit(+$event)">
          <option [value]="6">6 cặp (Nhanh)</option>
          <option [value]="8">8 cặp (Tiêu chuẩn)</option>
          <option [value]="10">10 cặp (Thử thách)</option>
          <option [value]="12">12 cặp (Chuyên sâu)</option>
        </select>
      </div>

      <div class="control-actions">
        <button
          type="button"
          class="icon-toggle"
          [class.active]="autoSpeech"
          title="Tự động đọc tiếng Anh khi chọn thẻ"
          (click)="toggleSpeech.emit()"
        >
          🔊 <span>Đọc từ</span>
        </button>
        <button
          type="button"
          class="icon-toggle"
          [class.active]="sfxEnabled"
          title="Bật/tắt hiệu ứng âm thanh"
          (click)="toggleSfx.emit()"
        >
          🔔 <span>Âm thanh</span>
        </button>
        <button type="button" class="btn-primary" (click)="newGame.emit()">
          ↻ Ván mới
        </button>
      </div>
    </section>
  `,
  styles: [`
    .icon-toggle {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 9px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-muted);
      font-weight: 600;
      font-size: 0.88rem;
      cursor: pointer;

      &.active {
        background: var(--primary-soft);
        color: var(--primary);
        border-color: #bfdbfe;
      }
    }
  `]
})
export class GameControlsComponent {
  @Input() mode: ToeicGameMode = 'column';
  @Input() topic = 'all';
  @Input() level = 'all';
  @Input() pairCount = 8;
  @Input() topics: ToeicTopic[] = [];
  @Input() autoSpeech = true;
  @Input() sfxEnabled = true;

  @Output() modeChange = new EventEmitter<ToeicGameMode>();
  @Output() topicChange = new EventEmitter<string>();
  @Output() levelChange = new EventEmitter<string>();
  @Output() pairCountChange = new EventEmitter<number>();
  @Output() toggleSpeech = new EventEmitter<void>();
  @Output() toggleSfx = new EventEmitter<void>();
  @Output() newGame = new EventEmitter<void>();
}
