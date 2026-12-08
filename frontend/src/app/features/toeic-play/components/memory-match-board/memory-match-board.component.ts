import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FlipCardData } from '../../../../core/models/learning.models';
import { FlipCardComponent } from '../../../../shared/components/flip-card/flip-card.component';

@Component({
  selector: 'app-memory-match-board',
  standalone: true,
  imports: [FlipCardComponent],
  template: `
    <div class="memory-grid">
      @for (card of cards; track card.uid) {
        <app-flip-card [card]="card" (cardClick)="cardClick.emit($event)" />
      }
    </div>
  `,
  styles: [`
    .memory-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;

      @media (max-width: 767px) {
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
      }

      @media (max-width: 480px) {
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
      }
    }
  `]
})
export class MemoryMatchBoardComponent {
  @Input() cards: FlipCardData[] = [];
  @Output() cardClick = new EventEmitter<FlipCardData>();
}
