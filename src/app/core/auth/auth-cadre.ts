import { Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

// Coque commune des pages d'authentification, d'après le gabarit « Nuedest » : carte à deux moitiés,
// formulaire à gauche, visuel fluide et cartes qui défilent à droite. Panneau de droite = dégradé bleu nuit du héros et du bandeau d'appel du site vitrine. Palette :
// bleu nuit #16306B, bleu #1B44BC, orange #F0A030 (réservé aux accents).
// Styles globaux (pas d'encapsulation, classes préfixées auth-) : les pages projetées s'en servent.
@Component({
  selector: 'app-auth-cadre',
  imports: [RouterLink],
  encapsulation: ViewEncapsulation.None,
  styles: `
    .auth-page { --nuit: #16306b; --bleu: #1b44bc; --or: #f0a030; --fond: #eef2fb; --doux: #4a5a85; min-height: 100vh; display: grid; place-items: center; padding: 2rem 1rem; font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif; color: var(--nuit); background: radial-gradient(50% 40% at 90% 5%, rgb(27 68 188 / .12), transparent 70%), radial-gradient(40% 35% at 5% 95%, rgb(240 160 48 / .12), transparent 70%), var(--fond); }
    .auth-carte { display: grid; grid-template-columns: 1fr 1fr; width: min(100%, 68rem); min-height: 36rem; overflow: hidden; background: #fff; border-radius: 1.25rem; box-shadow: 0 24px 60px rgb(22 48 107 / .18); }
    .auth-gauche { display: flex; flex-direction: column; justify-content: center; gap: .25rem; padding: 2.5rem clamp(1.5rem, 5vw, 3.5rem); }
    .auth-logo { display: inline-block; margin-bottom: 2rem; }
    .auth-logo img { display: block; height: 2.4rem; }
    .auth-titre { margin: 0; font-size: clamp(1.7rem, 3vw, 2rem); font-weight: 700; color: var(--nuit); }
    .auth-sous { margin: .35rem 0 1.5rem; font-size: .875rem; color: var(--doux); }
    .auth-form { display: grid; gap: 1rem; }
    .auth-champ { display: grid; gap: .4rem; }
    .auth-label { font-size: .8125rem; font-weight: 600; color: var(--nuit); }
    .auth-saisie { position: relative; display: block; }
    .auth-saisie input { width: 100%; box-sizing: border-box; padding: .8rem .95rem; font: inherit; font-size: .875rem; color: var(--nuit); background: #fff; border: 1px solid #dde3ef; border-radius: .5rem; }
    .auth-saisie input::placeholder { color: #8a97b8; }
    .auth-saisie input:focus { outline: 0; border-color: var(--bleu); box-shadow: 0 0 0 3px rgb(27 68 188 / .16); }
    .auth-oeil { position: absolute; right: .35rem; top: 50%; display: grid; place-items: center; width: 2.2rem; height: 2.2rem; padding: 0; color: #6b7a9e; background: none; border: 0; border-radius: .4rem; cursor: pointer; transform: translateY(-50%); }
    .auth-oeil:hover { color: var(--bleu); }
    .auth-deux { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; align-items: end; }
    .auth-ligne { display: flex; justify-content: flex-end; font-size: .8125rem; }
    .auth-lien { font-weight: 600; color: var(--bleu); text-decoration: none; }
    .auth-lien:hover { text-decoration: underline; }
    .auth-bouton { padding: .85rem 1rem; font: inherit; font-size: .9375rem; font-weight: 600; color: #fff; background: linear-gradient(110deg, #16306b 20%, #1b44bc 100%) 0 0 / 200% 100%; border: 0; border-radius: .5rem; cursor: pointer; }
    .auth-bouton:disabled { opacity: .6; cursor: progress; }
    .auth-pied { margin: 1.25rem 0 0; text-align: center; font-size: .8125rem; color: var(--doux); }
    .auth-erreur { margin: 1rem 0 0; padding: .7rem .9rem; font-size: .8125rem; color: #b42318; background: #fde8e6; border-radius: .5rem; }
    .auth-info { margin: 0 0 1rem; padding: .7rem .9rem; font-size: .8125rem; color: #166534; background: #dcfce7; border-radius: .5rem; }

    /* Moitié droite : visuel fluide et cartes qui défilent */
    .auth-droite { position: relative; display: grid; align-content: center; overflow: hidden; background: #16306b; }
    .auth-art { position: absolute; inset: -25%; background: radial-gradient(40% 35% at 22% 22%, rgb(79 123 255 / .6), transparent 70%), radial-gradient(32% 28% at 86% 14%, rgb(240 160 48 / .28), transparent 70%), radial-gradient(48% 42% at 74% 86%, rgb(27 68 188 / .9), transparent 70%), radial-gradient(36% 36% at 12% 88%, rgb(79 123 255 / .4), transparent 70%), repeating-radial-gradient(circle at 30% 40%, transparent 0 1.6rem, rgb(255 255 255 / .07) 1.65rem 1.75rem); filter: blur(10px); }
    .auth-bulle { position: absolute; border-radius: 50%; background: radial-gradient(circle at 30% 28%, rgb(255 255 255 / .75), rgb(255 255 255 / .12) 38%, rgb(79 123 255 / .35) 78%); box-shadow: inset 0 0 1.2rem rgb(255 255 255 / .35), 0 .6rem 1.4rem rgb(0 0 0 / .3); }
    .auth-bulle.b1 { left: 8%; top: 14%; width: 4.2rem; height: 4.2rem; }
    .auth-bulle.b2 { right: 10%; bottom: 14%; width: 6rem; height: 6rem; }
    .auth-bulle.b3 { left: 20%; bottom: 10%; width: 2.2rem; height: 2.2rem; }
    .auth-defile { position: relative; container-type: inline-size; overflow: hidden; padding: 1.5rem 0; }
    .auth-piste { display: flex; gap: 1.5rem; padding-left: 11cqw; }
    .auth-slide { flex: 0 0 78cqw; box-sizing: border-box; display: grid; gap: 1.1rem; padding: 1.4rem 1.5rem; background: #fff; border-radius: .9rem; box-shadow: 0 14px 34px rgb(22 48 107 / .22); }
    .auth-slide p { margin: 0; font-size: .9375rem; line-height: 1.6; color: var(--nuit); }
    .auth-slide footer { display: flex; align-items: center; gap: .75rem; font-size: .8125rem; color: var(--doux); }
    .auth-slide footer b { display: block; color: var(--nuit); font-size: .875rem; }
    .auth-slide .rond { display: grid; place-items: center; width: 2.4rem; height: 2.4rem; color: #fff; background: linear-gradient(135deg, #4f7bff, var(--bleu)); border-radius: 50%; }
    .auth-slide:nth-child(2) .rond { background: linear-gradient(135deg, #f6b34f, var(--or)); color: var(--nuit); }

    @keyframes auth-defile {
      0%, 27% { transform: translateX(0); }
      33%, 60% { transform: translateX(calc(-1 * (78cqw + 1.5rem))); }
      66%, 93% { transform: translateX(calc(-2 * (78cqw + 1.5rem))); }
      100% { transform: translateX(calc(-3 * (78cqw + 1.5rem))); }
    }
    @keyframes auth-derive { from { transform: translate(0, 0) rotate(0deg) scale(1); } to { transform: translate(3%, -4%) rotate(8deg) scale(1.08); } }
    @keyframes auth-flotte { from { transform: translateY(0); } to { transform: translateY(-1rem); } }
    @keyframes auth-entree { from { opacity: 0; transform: translateY(1.25rem); } to { opacity: 1; transform: none; } }
    @keyframes auth-carte { from { opacity: 0; transform: translateY(1.5rem) scale(.98); } to { opacity: 1; transform: none; } }

    @media (prefers-reduced-motion: no-preference) {
      .auth-carte { animation: auth-carte .6s ease backwards; }
      .auth-gauche > * { animation: auth-entree .6s ease backwards; }
      .auth-gauche > :nth-child(2) { animation-delay: .08s; }
      .auth-gauche > :nth-child(3) { animation-delay: .16s; }
      .auth-gauche > :nth-child(4) { animation-delay: .24s; }
      .auth-gauche > :nth-child(5) { animation-delay: .32s; }
      .auth-art { animation: auth-derive 12s ease-in-out infinite alternate; }
      .auth-bulle { animation: auth-flotte 5s ease-in-out infinite alternate; }
      .auth-bulle.b2 { animation-delay: -2s; }
      .auth-bulle.b3 { animation-delay: -3.5s; }
      .auth-piste { animation: auth-defile 15s ease-in-out infinite; }
      .auth-defile:hover .auth-piste { animation-play-state: paused; }
      .auth-saisie input, .auth-oeil { transition: border-color .2s ease, box-shadow .2s ease, color .2s ease; }
      .auth-bouton { transition: transform .2s ease, box-shadow .2s ease, background-position .45s ease; }
      .auth-bouton:not(:disabled):hover { transform: translateY(-2px); background-position: 100% 0; box-shadow: 0 10px 22px rgb(27 68 188 / .35); }
      .auth-bouton:not(:disabled):active { transform: translateY(0); }
      .auth-lien { transition: color .2s ease; }
      .auth-erreur, .auth-info { animation: auth-entree .3s ease; }
    }
    @media (max-width: 56rem) {
      .auth-carte { grid-template-columns: 1fr; min-height: 0; }
      .auth-droite { display: none; }
    }
  `,
  template: `
    <main class="auth-page">
      <div class="auth-carte">
        <section class="auth-gauche">
          <a class="auth-logo" routerLink="/" aria-label="Walima, accueil"><img src="walima_logo_horizontal.svg" alt="Walima" /></a>
          <ng-content />
        </section>
        <aside class="auth-droite" aria-hidden="true">
          <div class="auth-art"></div>
          <span class="auth-bulle b1"></span><span class="auth-bulle b2"></span><span class="auth-bulle b3"></span>
          <div class="auth-defile">
            <div class="auth-piste">
              @for (c of cartes; track $index) {
                <article class="auth-slide">
                  <p>{{ c.texte }}</p>
                  <footer>
                    <span class="rond">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        @switch (c.icone) {
                          @case ('suivi') { <path d="M4 19V5M4 19h16" /><path d="m8 15 4-5 3 3 5-7" /> }
                          @case ('sequestre') { <rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /> }
                          @default { <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" /><path d="m9 12 2 2 4-4" /> }
                        }
                      </svg>
                    </span>
                    <span><b>{{ c.titre }}</b>{{ c.detail }}</span>
                  </footer>
                </article>
              }
            </div>
          </div>
        </aside>
      </div>
    </main>
  `,
})
export class AuthCadre {
  // Les trois messages défilent puis le premier revient (copie en fin de piste pour boucler sans saut).
  protected readonly cartes = [
    { icone: 'suivi', texte: 'Chaque versement est enregistré et lisible par tous les membres du groupe.', titre: 'Des comptes clairs', detail: 'Tontines, épargne, associations' },
    { icone: 'sequestre', texte: 'Seul le système déclenche les versements : personne ne peut vider la caisse seul.', titre: 'Un séquestre par groupe', detail: 'Votre argent reste protégé' },
    { icone: 'bouclier', texte: 'Au-delà de 1 000 000 GNF, Walima demande votre code secret et un code reçu par SMS.', titre: 'Une sécurité renforcée', detail: 'PIN et code SMS' },
    { icone: 'suivi', texte: 'Chaque versement est enregistré et lisible par tous les membres du groupe.', titre: 'Des comptes clairs', detail: 'Tontines, épargne, associations' },
  ];
}
