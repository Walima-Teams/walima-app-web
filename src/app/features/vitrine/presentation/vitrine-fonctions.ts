import { DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LigneGrille, UniteTarif } from '../../tarifs/data-access/tarif.model';
import { TarifsPublicsApi } from '../data-access/tarifs-publics.api';

// Sections de la page « Services » tirées du gabarit Nappli (image 15) : quatre atouts, fonctionnalités
// principales en rangées alternées, liste des tarifs avec deux onglets. Palette du logo Walima.
// Les illustrations isométriques du gabarit sont remplacées par de vraies captures de l application (public/captures).
@Component({
  selector: 'app-vitrine-fonctions',
  imports: [RouterLink, DecimalPipe],
  styles: `
    :host { display: block; color: var(--nuit); }
    h2, h3, p { margin: 0; color: inherit; }
    .titre-centre { text-align: center; font-size: clamp(1.7rem, 3.2vw, 2.2rem); font-weight: 700; }

    /* Quatre atouts */
    .atouts { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.4rem; padding-top: 2.5rem; }
    .atout { position: relative; padding: 2.6rem 1.25rem 1.6rem; text-align: center; background: #fff; border-radius: .9rem; box-shadow: 0 10px 30px rgb(22 48 107 / .12); }
    .atout .badge { position: absolute; top: -1.6rem; left: 50%; display: grid; place-items: center; width: 3.2rem; height: 3.2rem; color: #fff; background: linear-gradient(135deg, #4f7bff, var(--bleu) 60%, var(--nuit)); border-radius: 50%; transform: translateX(-50%); box-shadow: 0 8px 18px rgb(27 68 188 / .4); }
    .atout h3 { font-size: .9375rem; font-weight: 700; margin-bottom: .5rem; }
    .atout p { font-size: .75rem; line-height: 1.6; color: #6b7a9e; }

    /* Fonctionnalités principales */
    .fonctions { padding: 6rem 0 5rem; }
    .rangees { position: relative; display: grid; gap: 4.5rem; margin-top: 3.5rem; }
    .rangees::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 2px dashed #cfd8ee; }
    .rangee { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 6rem; align-items: center; }
    .rangee.inverse .vignette { order: 2; }
    .num { position: absolute; left: 50%; top: 50%; z-index: 1; display: grid; place-items: center; width: 2.2rem; height: 2.2rem; font-size: .8125rem; font-weight: 700; color: #fff; background: var(--bleu); border: 4px solid #fff; border-radius: 50%; transform: translate(-50%, -50%); box-shadow: 0 4px 12px rgb(27 68 188 / .35); }
    .vignette { position: relative; display: grid; place-items: center; padding: 1.5rem 0; }
    .vignette::before { content: ''; position: absolute; inset: 4% 6%; background: linear-gradient(135deg, #dde6ff, #f1f5ff); border-radius: 1.5rem; transform: rotate(-3deg); }
    .vignette img { position: relative; display: block; width: min(100%, 13rem); height: auto; border: 6px solid var(--nuit); border-radius: 1.9rem; box-shadow: 0 22px 44px rgb(22 48 107 / .3); }
    .rangee h3 { font-size: 1.5rem; font-weight: 700; margin-bottom: .9rem; }
    .rangee p { max-width: 26rem; font-size: .875rem; line-height: 1.75; color: #4a5a85; }
    .lien { display: inline-flex; align-items: center; gap: .6rem; margin-top: 1.4rem; padding: .55rem .6rem .55rem 1.3rem; font-size: .75rem; font-weight: 600; color: var(--nuit); background: #eef2fb; border-radius: 999px; }
    .lien .fl { display: grid; place-items: center; width: 1.5rem; height: 1.5rem; color: #fff; background: #9db0dd; border-radius: 50%; }

    /* Tarifs */
    .tarifs { position: relative; overflow: hidden; padding: 8rem 0 5rem; color: #fff; background: radial-gradient(60% 80% at 100% 100%, rgb(79 123 255 / .7), transparent 70%), linear-gradient(135deg, #16306b, #1b44bc 60%, #4f7bff); }
    .tarifs::before { content: ''; position: absolute; top: -1px; left: -5%; width: 110%; height: 5.5rem; background: #fff; border-radius: 0 0 50% 50% / 0 0 100% 100%; }
    .tarifs .v-wrap { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; }
    .carte-tarif { padding: 2rem 2rem 1.75rem; color: var(--nuit); background: #fff; border-radius: .9rem; box-shadow: 0 24px 50px rgb(0 0 0 / .3); }
    .carte-tarif h3 { text-align: center; font-size: 1.35rem; font-weight: 700; }
    .carte-tarif ul { list-style: none; display: grid; gap: .7rem; margin: 1.25rem 0 0; padding: 0; font-size: .8125rem; color: #4a5a85; }
    .carte-tarif li { display: flex; align-items: center; gap: .7rem; }
    .carte-tarif li .c { display: grid; place-items: center; flex: none; width: 1.2rem; height: 1.2rem; color: #fff; background: #b8c4e6; border-radius: 50%; }
    .carte-tarif li b { margin-left: auto; padding-left: 1rem; color: var(--bleu); white-space: nowrap; }
    .carte-tarif .info { margin-top: 1rem; font-size: .8125rem; color: #6b7a9e; text-align: center; }
    .droite h2 { font-size: clamp(1.8rem, 3.4vw, 2.4rem); font-weight: 600; text-align: right; }
    .droite p { margin: 1rem 0 1.5rem; text-align: right; font-size: .875rem; line-height: 1.7; color: rgb(255 255 255 / .85); }
    .bascule { display: flex; width: max-content; margin-left: auto; padding: .25rem; background: rgb(255 255 255 / .12); border-radius: 999px; }
    .bascule button { padding: .55rem 1.4rem; font: inherit; font-size: .75rem; font-weight: 600; color: #fff; background: none; border: 0; border-radius: 999px; cursor: pointer; }
    .bascule button[aria-selected='true'] { color: var(--nuit); background: #fff; }
    .tarifs .plus { display: block; margin: 1.2rem 0 0 auto; width: max-content; font-size: .8125rem; font-weight: 600; color: #fff; text-decoration: underline; text-underline-offset: 4px; }

    @media (prefers-reduced-motion: no-preference) {
      .atout { transition: transform .3s ease, box-shadow .3s ease; }
      .atout:hover { transform: translateY(-8px); box-shadow: 0 18px 40px rgb(22 48 107 / .22); }
      .atout .badge { transition: transform .4s ease; }
      .atout:hover .badge { transform: translateX(-50%) rotate(360deg) scale(1.1); }
      .vignette img, .vignette::before { transition: transform .5s ease, box-shadow .5s ease; }
      .rangee:hover .vignette img { transform: scale(1.03) translateY(-4px); box-shadow: 0 26px 50px rgb(22 48 107 / .3); }
      .rangee:hover .vignette::before { transform: rotate(0deg) scale(1.02); }
      .num { transition: transform .3s ease, background-color .3s ease; }
      .rangee:hover .num { transform: translate(-50%, -50%) scale(1.25); background: var(--or); }
      .lien, .lien .fl { transition: transform .25s ease, background-color .25s ease, color .25s ease; }
      .lien:hover { transform: translateX(6px); background: var(--bleu); color: #fff; }
      .lien:hover .fl { background: var(--or); }
      .bascule button { transition: background-color .25s ease, color .25s ease; }
      .carte-tarif { transition: transform .3s ease; }
      .carte-tarif:hover { transform: translateY(-6px); }
      .carte-tarif ul { animation: apparait .35s ease; }
    }
    @keyframes apparait { from { opacity: 0; transform: translateY(.6rem); } to { opacity: 1; transform: none; } }
    @media (max-width: 62rem) {
      .atouts { grid-template-columns: 1fr 1fr; row-gap: 3rem; }
      .rangees::before, .num { display: none; }
      .rangee { grid-template-columns: 1fr; gap: 1.5rem; }
      .rangee.inverse .vignette { order: 0; }
      .tarifs .v-wrap { grid-template-columns: 1fr; }
      .droite h2, .droite p { text-align: left; }
      .bascule, .tarifs .plus { margin-left: 0; }
    }
    @media (max-width: 40rem) { .atouts { grid-template-columns: 1fr; } }
  `,
  template: `
    <div class="v-wrap">
      <div class="atouts">
        @for (a of atouts; track a.titre) {
          <article class="atout v-anim-t">
            <span class="badge" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                @switch (a.icone) {
                  @case ('main') { <path d="M9 11V5a1.5 1.5 0 0 1 3 0v5l5 1.2a2 2 0 0 1 1.5 2L18 19a2 2 0 0 1-2 1.8H11a2 2 0 0 1-1.6-.8L5 14.5a1.5 1.5 0 0 1 2.3-2L9 14" /> }
                  @case ('eclair') { <path d="M13 3 5 13h6l-1 8 8-10h-6l1-8z" /> }
                  @case ('bouclier') { <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" /><path d="m9 12 2 2 4-4" /> }
                  @default { <path d="M20 12a8 8 0 1 1-2.5-5.8" /><path d="M20 4v5h-5" /> }
                }
              </svg>
            </span>
            <h3>{{ a.titre }}</h3>
            <p>{{ a.texte }}</p>
          </article>
        }
      </div>
    </div>

    <section class="fonctions">
      <div class="v-wrap">
        <h2 class="titre-centre v-anim">Fonctionnalités principales</h2>
        <div class="rangees">
          @for (f of rangees; track f.titre; let i = $index) {
            <div class="rangee" [class.inverse]="i % 2 === 1">
              <span class="num" aria-hidden="true">{{ i + 1 }}</span>
              <div class="vignette" [class]="i % 2 === 1 ? 'v-anim-d' : 'v-anim-g'">
                <img [src]="f.photo" [alt]="f.alt" loading="lazy" />
              </div>
              <div [class]="i % 2 === 1 ? 'v-anim-g' : 'v-anim-d'">
                <h3>{{ f.titre }}</h3>
                <p>{{ f.texte }}</p>
                <a class="lien" routerLink="/connexion">
                  En savoir plus
                  <span class="fl" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg></span>
                </a>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="tarifs">
      <div class="v-wrap">
        <div class="carte-tarif v-anim-g">
          <h3>{{ onglet() === 'pourcent' ? 'En pourcentage' : 'En montant fixe' }}</h3>
          @if (erreur()) {
            <p class="info" role="alert">{{ erreur() }}</p>
          } @else if (grille() === null) {
            <p class="info">Chargement des tarifs…</p>
          } @else if (lignes().length === 0) {
            <p class="info">Aucun tarif de ce type pour le moment.</p>
          } @else {
            <ul>
              @for (l of lignes(); track l.cle) {
                <li>
                  <span class="c" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
                  {{ l.libelle }}
                  <b>{{ l.valeur | number: '1.0-4' }} {{ symbole(l.unite) }}</b>
                </li>
              }
            </ul>
          }
        </div>
        <div class="droite v-anim-d">
          <h2>Liste des tarifs</h2>
          <p>Des tarifs publics, clairs et à jour : vous savez toujours ce que vous payez avant de valider une opération.</p>
          <div class="bascule" role="tablist" aria-label="Type de tarif">
            <button type="button" role="tab" [attr.aria-selected]="onglet() === 'pourcent'" (click)="onglet.set('pourcent')">Pourcentage</button>
            <button type="button" role="tab" [attr.aria-selected]="onglet() === 'gnf'" (click)="onglet.set('gnf')">Montant fixe</button>
          </div>
          <a class="plus" routerLink="/tarifs">Voir la grille complète</a>
        </div>
      </div>
    </section>
  `,
})
export class VitrineFonctions implements OnInit {
  private readonly api = inject(TarifsPublicsApi);
  protected readonly grille = signal<LigneGrille[] | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly onglet = signal<UniteTarif>('pourcent');
  protected readonly lignes = computed(() => (this.grille() ?? []).filter((l) => l.unite === this.onglet()));

  protected readonly atouts = [
    { icone: 'main', titre: 'Gestion simple', texte: 'Cotiser, épargner et suivre chaque versement en quelques gestes.' },
    { icone: 'eclair', titre: 'Paiement rapide', texte: 'Un code QR à scanner suffit, sans espèces et sans erreur de montant.' },
    { icone: 'bouclier', titre: 'Sécurité renforcée', texte: 'Séquestre par groupe, PIN et code SMS pour les gros montants.' },
    { icone: 'cycle', titre: 'Versements automatiques', texte: 'Seul le système déclenche les versements : personne ne vide la caisse seul.' },
  ];
  protected readonly rangees = [
    { photo: 'captures/modules.jpg', alt: 'Écran des modules de l application', titre: 'Gestion simple', texte: 'Tontines, épargne projet, associations : tout se gère au même endroit. Chaque cotisation est enregistrée et chacun voit les mêmes comptes, sans cahier ni malentendu.' },
    { photo: 'captures/payer.jpg', alt: 'Écran de paiement par QR', titre: 'Paiement rapide', texte: 'Payez et encaissez par QR, en francs guinéens, au-dessus du mobile money. Les montants sont affichés en chiffres et en lettres pour que personne ne se trompe.' },
    { photo: 'captures/plafonds.jpg', alt: 'Écran des plafonds du compte', titre: 'Sécurité renforcée', texte: 'Chaque groupe a un séquestre, chaque transaction est protégée contre les doublons, et le code PIN s\'ajoute à un code SMS au-delà de 1 000 000 GNF.' },
    { photo: 'captures/budget.jpg', alt: 'Écran de vue d ensemble des enveloppes', titre: 'Versements automatiques', texte: 'Seul le système déclenche les versements du groupe, aux règles décidées ensemble. Les enveloppes budgétaires se dépensent uniquement via WalimaPay.' },
  ];

  async ngOnInit(): Promise<void> {
    try {
      this.grille.set(await firstValueFrom(this.api.lire()));
    } catch {
      this.erreur.set('Les tarifs ne sont pas disponibles pour le moment.');
    }
  }

  protected symbole(unite: UniteTarif): string {
    return unite === 'pourcent' ? '%' : 'GNF';
  }
}
