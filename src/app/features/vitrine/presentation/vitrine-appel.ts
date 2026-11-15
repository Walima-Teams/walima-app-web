import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Bandeau d'appel à l'action de l'accueil : texte et bouton à gauche, photo à droite avec le logo Walima.
// Couleurs du site : bleu nuit #16306B, orange #F0A030 pour le bouton.
@Component({
  selector: 'app-vitrine-appel',
  imports: [RouterLink],
  styles: `
    :host { display: block; margin-bottom: 2.75rem; --nuit: #16306b; --or: #f0a030; }
    h2, p { margin: 0; color: inherit; }
    .bandeau { position: relative; display: grid; grid-template-columns: 1.05fr .95fr; min-height: 17rem; overflow: hidden; color: #fff; background: radial-gradient(60% 90% at 0 100%, rgb(79 123 255 / .35), transparent 70%), var(--nuit); border-radius: 1.5rem; box-shadow: 0 18px 44px rgb(22 48 107 / .28); }
    .bandeau::before { content: ''; position: absolute; right: 38%; top: -4rem; width: 14rem; height: 10rem; background: rgb(255 255 255 / .06); border-radius: 0 0 0 100%; }
    .texte { position: relative; z-index: 1; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; gap: 1rem; padding: 2.5rem 2.75rem; }
    .sur-titre { display: flex; align-items: center; gap: .7rem; font-size: .75rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--or); }
    .sur-titre::before { content: ''; width: 2rem; height: 3px; background: var(--or); border-radius: 2px; transform: rotate(-8deg); }
    h2 { font-family: 'Montserrat', 'Inter', sans-serif; font-size: clamp(1.5rem, 2.8vw, 2.1rem); font-weight: 800; line-height: 1.15; }
    p { max-width: 28rem; font-size: .9375rem; line-height: 1.6; color: rgb(255 255 255 / .82); }
    .bouton { display: inline-flex; align-items: center; gap: .6rem; margin-top: .5rem; padding: .85rem 1.5rem; font-size: .875rem; font-weight: 700; color: var(--nuit); text-decoration: none; background: linear-gradient(135deg, #f6b34f, var(--or)); border-radius: .75rem; box-shadow: 0 10px 24px rgb(240 160 48 / .4); }
    .photo { position: relative; min-height: 15rem; background: url('/photos/accueil-hero.jpg') 72% 22% / cover no-repeat; }
    .photo::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, var(--nuit) 0%, rgb(22 48 107 / .7) 30%, rgb(22 48 107 / .08) 75%); }
    .logo { position: absolute; z-index: 1; left: 7%; top: 16%; width: min(52%, 13rem); height: auto; filter: drop-shadow(0 4px 14px rgb(0 0 0 / .4)); }
    @media (prefers-reduced-motion: no-preference) {
      .bouton { transition: transform .2s ease, box-shadow .25s ease; }
      .bouton:hover { transform: translateY(-3px); box-shadow: 0 16px 30px rgb(240 160 48 / .55); }
      .bouton svg { transition: transform .25s ease; }
      .bouton:hover svg { transform: translateX(5px); }
      .photo { transition: background-position .6s ease; }
      .bandeau:hover .photo { background-position: 78% 22%; }
      .logo { animation: flotte 5s ease-in-out infinite alternate; }
    }
    @keyframes flotte { from { transform: translateY(0); } to { transform: translateY(-.6rem); } }
    @media (max-width: 48rem) {
      .bandeau { grid-template-columns: 1fr; }
      .texte { padding: 2rem 1.5rem; }
      .photo { min-height: 13rem; }
    }
  `,
  template: `
    <div class="bandeau">
      <div class="texte">
        <span class="sur-titre">Pour votre communauté</span>
        <h2>L'essentiel pour gérer l'argent de votre communauté</h2>
        <p>Cotiser, épargner et payer sans espèces, avec des comptes que tous les membres peuvent lire.</p>
        <a class="bouton" routerLink="/inscription">
          Créer un compte
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </a>
      </div>
      <div class="photo" role="img" aria-label="Deux personnes sourient devant un ordinateur">
        <img class="logo" src="walima_logo_horizontal_sombre.svg" alt="Walima" />
      </div>
    </div>
  `,
})
export class VitrineAppel {}
