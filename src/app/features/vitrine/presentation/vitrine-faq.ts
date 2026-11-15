import { Component, computed, signal } from '@angular/core';
import { CONTACT } from './vitrine-contact';
import { VitrineAccordeon } from './vitrine-accordeon';
import { VitrineBandeau } from './vitrine-bandeau';
import { FAQ, Question } from './vitrine-faq-data';

// Page FAQ : copie du gabarit Nionx (image 14) sous le bandeau des pages intérieures, palette du logo Walima.
@Component({
  selector: 'app-vitrine-faq',
  imports: [VitrineBandeau, VitrineAccordeon],
  styles: `
    :host { display: block; color: var(--nuit); padding-bottom: 5rem; }
    h2, h3, p { margin: 0; color: inherit; }
    .aide { position: relative; margin-top: 1rem; padding: 3.5rem 1.5rem 3rem; text-align: center; background: var(--fond); border-radius: 1.5rem; }
    .aide .logo { position: absolute; top: -1.5rem; left: 50%; transform: translateX(-50%); padding: .5rem 1.4rem; background: #fff; border-radius: 999px; }
    .aide .logo img { display: block; height: 2rem; }
    .aide h2 { font-size: clamp(1.6rem, 3.2vw, 2rem); font-weight: 700; margin-bottom: 1.5rem; }
    .recherche { display: block; position: relative; max-width: 26rem; margin-inline: auto; }
    .recherche svg { position: absolute; left: 1rem; top: 50%; transform: translateY(-50%); color: #6b7a9e; }
    .recherche input { width: 100%; box-sizing: border-box; padding: .9rem 1rem .9rem 2.7rem; font: inherit; font-size: .875rem; color: var(--nuit); background: #fff; border: 1px solid transparent; border-radius: .6rem; box-shadow: 0 4px 16px rgb(22 48 107 / .08); }

    .grille { display: grid; grid-template-columns: 19rem 1fr; gap: 2rem; align-items: start; margin-top: 3rem; }
    .cote { display: grid; border-radius: 1.5rem; overflow: hidden; box-shadow: 0 14px 34px rgb(22 48 107 / .15); }
    .cote > div { display: grid; justify-items: center; gap: .6rem; padding: 2rem 1.5rem; text-align: center; }
    .cote .bleu { background: radial-gradient(90% 70% at 20% 0, #3a62d6, var(--bleu)); color: #fff; }
    .cote .clair { background: var(--fond); }
    .cote h3 { font-size: 1.25rem; font-weight: 700; line-height: 1.25; }
    .cote small { font-size: .8125rem; opacity: .85; }
    .cote a { font-weight: 700; }
    .cote .rond { display: grid; place-items: center; width: 3rem; height: 3rem; border-radius: 50%; background: #fff; color: var(--bleu); }
    .cote .clair .rond { background: #fff; box-shadow: 0 4px 12px rgb(22 48 107 / .12); }
    .cote .tel { font-size: 1.5rem; font-weight: 700; color: var(--nuit); }
    .vide { padding: 2rem; text-align: center; color: #6b7a9e; background: var(--fond); border-radius: .75rem; }

    @media (prefers-reduced-motion: no-preference) {
      .recherche input { transition: border-color .2s ease, box-shadow .2s ease; }
      .recherche input:focus { outline: 0; border-color: var(--bleu); box-shadow: 0 0 0 3px rgb(27 68 188 / .18); }
      .cote .rond { transition: transform .3s ease; }
      .cote > div:hover .rond { transform: scale(1.15) rotate(-8deg); }
    }
    @media (max-width: 62rem) { .grille { grid-template-columns: 1fr; } }
  `,
  template: `
    <app-vitrine-bandeau titre="FAQ" />
    <div class="v-wrap">
      <section class="aide v-anim-z">
        <div class="logo"><img src="walima_logo_horizontal.svg" alt="Walima" /></div>
        <h2>Comment pouvons-nous vous aider ?</h2>
        <label class="recherche">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" placeholder="Rechercher une question" aria-label="Rechercher une question" [value]="recherche()" (input)="recherche.set($any($event.target).value)" />
        </label>
      </section>

      <div class="grille">
        <aside class="cote v-anim-g">
          <div class="bleu">
            <h3>Une question ? Écrivez-nous !</h3>
            <span class="rond">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
            </span>
            <small>Obtenez une réponse rapide</small>
            @if (contact.email) {
              <a [href]="'mailto:' + contact.email">{{ contact.email }}</a>
            }
          </div>
          <div class="clair">
            <h3>Encore des questions ? Appelez-nous !</h3>
            <span class="rond">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z" /></svg>
            </span>
            <small>Appelez-nous</small>
            @if (contact.telephone) {
              <a class="tel" [href]="'tel:' + telBrut">{{ contact.telephone }}</a>
            }
          </div>
        </aside>

        <div class="v-anim-d">
          @if (filtrees().length) {
            <app-vitrine-accordeon [questions]="filtrees()" />
          } @else {
            <p class="vide" role="status">Aucune question ne correspond à « {{ recherche() }} ». Écrivez-nous, nous vous répondrons.</p>
          }
        </div>
      </div>
    </div>
  `,
})
export class VitrineFaq {
  protected readonly contact = CONTACT;
  protected readonly telBrut = CONTACT.telephone.replace(/\s/g, '');
  protected readonly recherche = signal('');
  private readonly toutes: Question[] = FAQ.flatMap((r) => r.questions);
  protected readonly filtrees = computed(() => {
    const t = this.recherche().trim().toLowerCase();
    return t ? this.toutes.filter((x) => (x.q + ' ' + x.r).toLowerCase().includes(t)) : this.toutes;
  });
}
