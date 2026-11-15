import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

// Bandeau de titre des pages intérieures (gabarit Bizplan) : bandeau photo, boîte bleu nuit aux bas de coins rentrés, fil d'Ariane.
// Photo : public/photos/bandeau-interne.jpg (Pexels, libre de droits), passée en niveaux de gris.
@Component({
  selector: 'app-vitrine-bandeau',
  imports: [RouterLink],
  styles: `
    :host { display: block; position: relative; height: 17rem; margin-bottom: 9rem; background: #8d99b8; }
    :host::before { content: ''; position: absolute; inset: 0; background: url('/photos/bandeau-interne.jpg') center 19% / cover no-repeat; filter: grayscale(1) contrast(1.05); }
    @media (min-width: 62rem) and (prefers-reduced-motion: no-preference) {
      :host::before { background-attachment: fixed; }
    }
    :host::after { content: ''; position: absolute; inset: 0; background: rgb(22 48 107 / .3); }
    .boite { z-index: 1; position: absolute; left: 50%; top: 10rem; transform: translateX(-50%); width: min(100% - 2rem, 54rem); height: 11.2rem; display: grid; place-content: center; justify-items: center; gap: .9rem; background: #16306b; color: #fff; text-align: center; clip-path: polygon(0 0, 100% 0, 96% 100%, 4% 100%); }
    h1 { margin: 0; color: #fff; font-family: 'Montserrat', 'Inter', sans-serif; font-weight: 800; font-size: clamp(1.5rem, 3.4vw, 2.25rem); text-transform: uppercase; letter-spacing: .01em; }
    .fil { display: flex; align-items: center; gap: .6rem; font-size: .8125rem; }
    .fil a { color: #9db6ff; }
  `,
  template: `
    <div class="boite">
      <h1>{{ titre() }}</h1>
      <div class="fil"><a routerLink="/">Accueil</a><span aria-hidden="true">→</span><span>{{ titre() }}</span></div>
    </div>
  `,
})
export class VitrineBandeau {
  readonly titre = input.required<string>();
}
