import { Component, computed, signal } from '@angular/core';
import { CONTACT } from './vitrine-contact';
import { VitrineAccordeon } from './vitrine-accordeon';
import { FAQ } from './vitrine-faq-data';

// Sections de la page « À propos » tirées du gabarit Cyfonii (image 13) : vision et mission, chiffres clés,
// questions par rubrique, lettre d'information. Fond clair, palette du logo Walima.
@Component({
  selector: 'app-vitrine-apropos-sections',
  imports: [VitrineAccordeon],
  styles: `
    :host { display: block; position: relative; overflow: hidden; color: var(--nuit); background: radial-gradient(50% 30% at 92% 6%, rgb(27 68 188 / .1), transparent 70%), radial-gradient(40% 25% at 4% 55%, rgb(240 160 48 / .1), transparent 70%), linear-gradient(#f4f6fb, #eef2fb); }
    h2, h3, p { margin: 0; color: inherit; }
    .bloc { padding: 5rem 0; }
    .pastille { display: inline-block; padding: .35rem .9rem; font-size: .75rem; font-weight: 700; color: var(--bleu); background: rgb(27 68 188 / .08); border: 1px solid rgb(27 68 188 / .2); border-radius: 999px; }
    h2.grand { margin: 1.1rem 0 1rem; font-size: clamp(1.9rem, 4vw, 2.75rem); font-weight: 700; }
    .texte p { max-width: 28rem; font-size: .875rem; line-height: 1.75; color: #4a5a85; }

    /* Vision et mission */
    .vm { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; align-items: center; }
    .vm .texte + .texte { margin-top: 3rem; }
    .collage { position: relative; min-height: 32rem; }
    .collage img { position: absolute; object-fit: cover; border-radius: 1.5rem; box-shadow: 0 18px 40px rgb(22 48 107 / .25); border: 4px solid #fff; }
    .collage .a { left: 14%; top: 0; width: 56%; height: 70%; }
    .collage .b { left: 0; bottom: 6%; width: 38%; height: 36%; }
    .collage .c { right: 0; top: 10%; width: 28%; height: 24%; border-radius: 1rem; }
    .collage .d { right: 0; bottom: 0; width: 42%; height: 32%; }
    .collage .halo { position: absolute; inset: 8% 8% 8% 18%; border-radius: 40% 60% 55% 45%; background: radial-gradient(circle, rgb(27 68 188 / .16), transparent 70%); filter: blur(10px); }

    /* Chiffres clés */
    .chiffres { position: relative; color: #fff; display: grid; grid-template-columns: repeat(3, 1fr) 1.3fr; align-items: center; gap: 1.5rem; padding: 2.25rem 2.5rem; min-height: 9.5rem; background: linear-gradient(120deg, #1b44bc, #4f7bff 70%, #7fa0ff); border-radius: 1.25rem; box-shadow: 0 18px 44px rgb(27 68 188 / .45); }
    .chiffres .stat { display: grid; justify-items: center; gap: .45rem; text-align: center; }
    .chiffres .rond { display: grid; place-items: center; width: 2.9rem; height: 2.9rem; border-radius: 50%; background: rgb(255 255 255 / .25); }
    .chiffres b { font-size: 1.9rem; line-height: 1; font-weight: 700; }
    .chiffres small { font-size: .75rem; opacity: .9; max-width: 11rem; }
    .orbes { position: relative; height: 100%; min-height: 8rem; }
    .orbes i { position: absolute; border-radius: 50%; }
    .orbes .o1 { right: 4rem; top: -3.2rem; width: 8.5rem; height: 8.5rem; background: radial-gradient(circle at 30% 30%, #ffd08a, #f0a030 55%, #c97410); box-shadow: 0 0 0 .9rem rgb(255 255 255 / .1), 0 0 0 1.8rem rgb(255 255 255 / .06); }
    .orbes .o2 { right: 0; bottom: -3.4rem; width: 5.5rem; height: 5.5rem; background: radial-gradient(circle at 30% 30%, #6f93ff, #16306b); }
    .orbes .o3 { right: 10rem; bottom: -.5rem; width: 2rem; height: 2rem; background: radial-gradient(circle at 30% 30%, #ffd08a, #f0a030); }

    /* Questions par rubrique */
    .onglets { display: flex; flex-wrap: wrap; justify-content: center; gap: .6rem; margin-bottom: 1.25rem; }
    .onglets button { padding: .5rem 1.1rem; font: inherit; font-size: .75rem; font-weight: 700; color: var(--nuit); background: #fff; box-shadow: 0 2px 8px rgb(22 48 107 / .08); border: 0; border-radius: .4rem; cursor: pointer; }
    .onglets button[aria-selected='true'] { color: #fff; background: linear-gradient(120deg, #1b44bc, #4f7bff); box-shadow: 0 6px 18px rgb(27 68 188 / .5); }
    .filet-onglets { height: 1px; margin-bottom: 1.5rem; background: rgb(22 48 107 / .12); }
    .faq { display: grid; grid-template-columns: 1fr 1fr; gap: 0 1.25rem; }

    /* Lettre d'information */
    .lettre { text-align: center; }
    .lettre h2 { font-size: clamp(1.8rem, 3.6vw, 2.5rem); font-weight: 700; }
    .lettre .sous { margin-top: .5rem; font-size: .8125rem; color: #4a5a85; }
    .lettre form { display: grid; justify-items: center; gap: 1rem; margin-top: 1.75rem; }
    .lettre input { width: min(100%, 26rem); box-sizing: border-box; padding: .9rem 1rem; font: inherit; font-size: .875rem; color: var(--nuit); background: #fff; border: 1px solid #dde3ef; border-radius: .5rem; }
    .lettre input::placeholder { color: #8a97b8; }
    .lettre button { padding: .8rem 2.4rem; font: inherit; font-size: .875rem; font-weight: 700; color: #fff; background: linear-gradient(120deg, #1b44bc, #4f7bff); border: 0; border-radius: .5rem; cursor: pointer; box-shadow: 0 8px 22px rgb(27 68 188 / .5); }

    @media (prefers-reduced-motion: no-preference) {
      .collage img { animation: bob 6s ease-in-out infinite alternate; }
      .collage .b { animation-delay: -1.5s; }
      .collage .c { animation-delay: -3s; }
      .collage .d { animation-delay: -4.5s; }
      .orbes i { animation: bob 5s ease-in-out infinite alternate; }
      .orbes .o2 { animation-delay: -2s; }
      .orbes .o3 { animation-delay: -3.5s; }
      .chiffres .stat .rond { transition: transform .3s ease, background-color .3s ease; }
      .chiffres .stat:hover .rond { transform: scale(1.2) rotate(-8deg); background: rgb(255 255 255 / .4); }
      .onglets button { transition: background-color .25s ease, transform .25s ease, box-shadow .25s ease; }
      .onglets button:hover { transform: translateY(-2px); background: #e8eefc; }
      .lettre input { transition: border-color .2s ease, box-shadow .2s ease; }
      .lettre input:focus { outline: 0; border-color: #4f7bff; box-shadow: 0 0 0 3px rgb(79 123 255 / .3); }
      .lettre button { transition: transform .2s ease, box-shadow .2s ease; }
      .lettre button:hover { transform: translateY(-3px); box-shadow: 0 14px 30px rgb(27 68 188 / .6); }
      .faq { animation: apparait .4s ease; }
    }
    @keyframes bob { from { transform: translateY(0); } to { transform: translateY(-.9rem); } }
    @keyframes apparait { from { opacity: 0; transform: translateY(.75rem); } to { opacity: 1; transform: none; } }
    @media (max-width: 62rem) {
      .vm { grid-template-columns: 1fr; }
      .collage { min-height: 26rem; }
      .chiffres { grid-template-columns: 1fr; padding: 2rem 1.5rem; }
      .orbes { display: none; }
      .faq { grid-template-columns: 1fr; }
    }
  `,
  template: `
    <section class="bloc">
      <div class="v-wrap vm">
        <div>
          <div class="texte v-anim-g">
            <span class="pastille">Notre vision</span>
            <h2 class="grand">Notre vision</h2>
            <p>
              Walima veut que chaque famille, chaque tontine et chaque association de Guinée gère son argent
              en confiance : des comptes clairs, lisibles par tous, en francs guinéens.
            </p>
          </div>
          <div class="texte v-anim-g">
            <span class="pastille">Notre mission</span>
            <h2 class="grand">Notre mission</h2>
            <p>
              Rendre l'argent du groupe lisible, suivi et sûr : chaque versement est enregistré, seul le système
              déclenche les versements, et nous ne remplaçons jamais votre opérateur de mobile money.
            </p>
          </div>
        </div>
        <div class="collage v-anim-d" aria-hidden="true">
          <div class="halo"></div>
          <img class="a" src="photos/service-tontines.jpg" alt="" loading="lazy" />
          <img class="b" src="photos/apropos-tontines.jpg" alt="" loading="lazy" />
          <img class="c" src="photos/contact.jpg" alt="" loading="lazy" />
          <img class="d" src="photos/accueil-equipe.jpg" alt="" loading="lazy" />
        </div>
      </div>
    </section>

    <section class="bloc" style="padding-top: 0">
      <div class="v-wrap">
        <div class="chiffres v-anim-z">
          @for (c of chiffres; track c.libelle) {
            <div class="stat">
              <span class="rond" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  @switch (c.icone) {
                    @case ('bouclier') { <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" /><path d="m9 12 2 2 4-4" /> }
                    @case ('cle') { <circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3" /> }
                    @default { <circle cx="12" cy="12" r="9" /><path d="M9 9.5c0-1 1-2 3-2s3 .8 3 2-1 1.6-3 2-3 1-3 2.2 1 2.3 3 2.3 3-1 3-2" /> }
                  }
                </svg>
              </span>
              <b>{{ c.valeur }}</b>
              <small>{{ c.libelle }}</small>
            </div>
          }
          <div class="orbes" aria-hidden="true"><i class="o1"></i><i class="o2"></i><i class="o3"></i></div>
        </div>
      </div>
    </section>

    <section class="bloc" style="padding-top: 0">
      <div class="v-wrap">
        <div class="onglets v-anim" role="tablist" aria-label="Rubriques de questions">
          @for (r of rubriques; track r.titre; let i = $index) {
            <button type="button" role="tab" [attr.aria-selected]="actif() === i" (click)="actif.set(i)">{{ r.titre }}</button>
          }
        </div>
        <div class="filet-onglets"></div>
        <div class="faq v-anim-z">
          <app-vitrine-accordeon [questions]="gauche()" />
          <app-vitrine-accordeon [questions]="droite()" />
        </div>
      </div>
    </section>

    <section class="bloc lettre" style="padding-top: 1rem">
      <div class="v-wrap v-anim-z">
        <h2>Restez informé</h2>
        <p class="sous">Recevez les nouveautés de Walima</p>
        <form (submit)="sinscrire($event, courriel.value)">
          <input #courriel type="email" name="email" placeholder="Votre e-mail" aria-label="Votre e-mail" required autocomplete="email" />
          <button type="submit">S'abonner</button>
        </form>
      </div>
    </section>
  `,
})
export class VitrineAProposSections {
  protected readonly rubriques = FAQ;
  protected readonly actif = signal(0);
  protected readonly gauche = computed(() => this.rubriques[this.actif()].questions.filter((_, i) => i % 2 === 0));
  protected readonly droite = computed(() => this.rubriques[this.actif()].questions.filter((_, i) => i % 2 === 1));
  protected readonly chiffres = [
    { icone: 'bouclier', valeur: '3', libelle: 'niveaux de vérification d\'identité' },
    { icone: 'cle', valeur: 'PIN + SMS', libelle: 'au-delà de 1 000 000 GNF' },
    { icone: 'gnf', valeur: '100 %', libelle: 'en francs guinéens' },
  ];

  // shortcut: pas de liste d'abonnés côté serveur, l'inscription ouvre le client e-mail de l'utilisateur ; à remplacer par une route du back si besoin.
  protected sinscrire(e: Event, courriel: string): void {
    e.preventDefault();
    if (!CONTACT.email) return;
    window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Inscription aux nouveautés Walima')}&body=${encodeURIComponent('Merci de m\'inscrire aux nouveautés : ' + courriel)}`;
  }
}
