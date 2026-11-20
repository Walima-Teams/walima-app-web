import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';

/** Note sur 5 et nombre d'avis d'une boutique (35.6) ; rien d'inventé sans avis. */
@Component({
  selector: 'app-note-boutique',
  imports: [DecimalPipe],
  styles: `
    :host { display: inline-flex; align-items: center; gap: .3rem; font-size: .8125rem; color: var(--wl-texte-doux); }
    svg { flex: none; color: var(--wl-or); }
    strong { color: var(--wl-nuit); }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `,
  template: `
    @if (avis() > 0) {
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>
      <span><strong>{{ note() | number: '1.1-1' }}</strong><span class="sr"> sur 5</span> · {{ avis() }} avis</span>
    } @else {
      <span>Pas encore d'avis</span>
    }
  `,
})
export class NoteBoutique {
  readonly note = input.required<number>();
  readonly avis = input.required<number>();
}
