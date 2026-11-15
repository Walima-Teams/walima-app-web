import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { LigneGrille, UniteTarif } from '../../tarifs/data-access/tarif.model';
import { TarifsPublicsApi } from '../data-access/tarifs-publics.api';

// Page Tarifs : copie du gabarit « Pricing » (cartes de prix sur un bandeau dégradé, interrupteur, dernière
// carte sombre). Une carte par tarif public (API), l'interrupteur sépare pourcentages et montants fixes.
// Palette du logo Walima : bleu nuit #16306B, bleu #1B44BC, orange #F0A030 pour l'appel final.
@Component({
  selector: 'app-vitrine-tarifs',
  imports: [RouterLink, DecimalPipe, DatePipe],
  styles: `
    :host { display: block; --nuit: #16306b; --bleu: #1b44bc; --or: #f0a030; --doux: #4a5a85; color: var(--nuit); }
    h1, h2, p { margin: 0; color: inherit; }

    /* Bandeau dégradé */
    .entete { position: relative; overflow: hidden; padding: 4.5rem 0 13rem; text-align: center; color: #fff; background: radial-gradient(50% 70% at 85% 10%, rgb(255 255 255 / .22), transparent 70%), linear-gradient(135deg, #16306b 0%, #1b44bc 55%, #4f7bff); }
    .entete::before, .entete::after { content: ''; position: absolute; width: 60rem; height: 14rem; background: rgb(255 255 255 / .06); transform: rotate(-24deg); }
    .entete::before { left: -18rem; top: 2rem; }
    .entete::after { right: -20rem; top: 12rem; background: rgb(255 255 255 / .05); }
    .entete h1 { position: relative; font-size: clamp(2rem, 4vw, 2.75rem); font-weight: 700; }
    .entete .v-wrap { position: relative; }

    /* Interrupteur */
    .bascule { display: inline-flex; align-items: center; gap: .8rem; margin-top: 1.1rem; font-size: .8125rem; }
    .bascule span { opacity: .75; }
    .bascule span.actif { opacity: 1; font-weight: 700; }
    .bascule button { position: relative; width: 2.9rem; height: 1.6rem; padding: 0; background: rgb(255 255 255 / .25); border: 0; border-radius: 999px; cursor: pointer; }
    .bascule button::after { content: ''; position: absolute; top: .2rem; left: .2rem; width: 1.2rem; height: 1.2rem; background: var(--or); border-radius: 50%; transition: transform .3s cubic-bezier(.3, 1.4, .5, 1); }
    .bascule button[aria-checked='true']::after { transform: translateX(1.3rem); }

    /* Cartes de prix, à cheval sur le dégradé et le fond blanc */
    .corps { position: relative; margin-top: -9.5rem; padding-bottom: 5rem; background: linear-gradient(to bottom, transparent 9.5rem, #fff 9.5rem); }
    .grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(13.5rem, 1fr)); gap: 1rem; align-items: stretch; }
    .plan { display: flex; flex-direction: column; text-align: center; background: #fff; border-radius: .35rem; box-shadow: 0 12px 34px rgb(22 48 107 / .18); overflow: hidden; }
    .plan header { padding: 1.5rem 1rem 1.1rem; }
    .plan .nom { min-height: 2.4rem; display: grid; place-items: center; font-size: .6875rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--doux); }
    .iso { position: relative; width: 3.4rem; height: 3.4rem; margin: 1rem auto .7rem; perspective: 300px; }
    .iso i { position: absolute; inset: 0; border-radius: .2rem; background: color-mix(in srgb, #1b44bc calc(var(--k) * 28%), #dbe6ff); box-shadow: 0 .45rem .7rem rgb(27 68 188 / .22); transform: translateY(calc(var(--k) * -.45rem)) rotateX(60deg) rotateZ(45deg); }
    .prix { font-size: 1.9rem; font-weight: 700; line-height: 1.1; color: var(--bleu); }
    .prix small { font-size: 1rem; }
    .sous { margin-top: .2rem; font-size: .6875rem; color: #8a97b8; }
    .lignes { border-top: 1px solid #eef1f8; background: #f8f9fd; }
    .ligne { padding: 1rem .75rem; border-bottom: 1px solid #eef1f8; }
    .ligne b { display: block; font-size: 1rem; font-weight: 700; color: var(--nuit); }
    .ligne span { display: block; margin-top: .15rem; font-size: .6875rem; color: #8a97b8; }
    .desc { flex: 1; padding: 1.2rem 1rem; font-size: .75rem; line-height: 1.6; color: var(--doux); }
    .souscrire { margin: 0 1rem 1.25rem; padding: .75rem; font-size: .6875rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #fff; background: var(--bleu); border-radius: .25rem; }

    /* Dernière carte, sombre */
    .plan.sombre { color: #fff; background: linear-gradient(#16306b, #0f2150); }
    .plan.sombre .nom { color: #9db6ff; }
    .plan.sombre .talk { font-size: 1.6rem; font-weight: 600; }
    .plan.sombre .sous { color: #9db6ff; }
    .plan.sombre .lignes { padding: 1.5rem 1rem; text-align: center; background: transparent; border-color: rgb(255 255 255 / .12); }
    .plan.sombre .lignes p { padding: .45rem 0; font-size: .8125rem; }
    .plan.sombre .souscrire { color: var(--nuit); background: var(--or); }
    .plan.sombre .desc { color: rgb(255 255 255 / .75); border-top: 1px solid rgb(255 255 255 / .12); }

    .info { grid-column: 1 / -1; padding: 2rem; text-align: center; color: var(--doux); background: #fff; border-radius: .5rem; box-shadow: 0 12px 34px rgb(22 48 107 / .15); }
    .info.erreur { color: #b42318; }

    @media (prefers-reduced-motion: no-preference) {
      .entete { background-size: 140% 140%, 100% 100%; animation: derive 14s ease-in-out infinite alternate; }
      .entete::before { animation: glisse 16s ease-in-out infinite alternate; }
      .plan { transition: transform .3s ease, box-shadow .3s ease; }
      .plan:hover { transform: translateY(-10px); box-shadow: 0 24px 50px rgb(22 48 107 / .28); }
      .iso i { transition: transform .45s ease; }
      .plan:hover .iso i { transform: translateY(calc(var(--k) * -.9rem)) rotateX(60deg) rotateZ(225deg); }
      .prix { transition: transform .3s ease; }
      .plan:hover .prix { transform: scale(1.08); }
      .souscrire { transition: transform .2s ease, background-color .2s ease, box-shadow .2s ease; }
      .souscrire:hover { transform: translateY(-2px); background: var(--nuit); box-shadow: 0 8px 18px rgb(22 48 107 / .35); }
      .plan.sombre .souscrire:hover { background: #f6b34f; }
      .grille.change .plan { animation: arrive .4s ease backwards; }
    }
    @keyframes derive { from { background-position: 0 0, 0 0; } to { background-position: 30% 20%, 0 0; } }
    @keyframes glisse { from { transform: rotate(-24deg) translateX(0); } to { transform: rotate(-24deg) translateX(5rem); } }
    @keyframes arrive { from { opacity: 0; transform: translateY(1rem) scale(.97); } to { opacity: 1; transform: none; } }
    @media (max-width: 40rem) { .entete { padding-bottom: 11rem; } .corps { margin-top: -8rem; background: linear-gradient(to bottom, transparent 8rem, #fff 8rem); } }
  `,
  template: `
    <section class="entete">
      <div class="v-wrap v-entree">
        <h1>Nos tarifs</h1>
        <div class="bascule">
          <span [class.actif]="onglet() === 'pourcent'">Pourcentage</span>
          <button type="button" role="switch" aria-label="Afficher les montants fixes" [attr.aria-checked]="onglet() === 'gnf'" (click)="basculer()"></button>
          <span [class.actif]="onglet() === 'gnf'">Montant fixe</span>
        </div>
      </div>
    </section>

    <section class="corps">
      <div class="v-wrap">
        <div class="grille" [class.change]="changement()">
          @if (erreur()) {
            <p class="info erreur" role="alert">{{ erreur() }}</p>
          } @else if (grille() === null) {
            <p class="info">Chargement des tarifs…</p>
          } @else {
            @for (l of lignes(); track l.cle; let i = $index) {
              <article class="plan v-anim-t">
                <header>
                  <h2 class="nom">{{ l.libelle }}</h2>
                  <div class="iso" aria-hidden="true">
                    @for (k of couches(i); track k) { <i [style.--k]="k"></i> }
                  </div>
                  <p class="prix">{{ l.valeur | number: '1.0-4' }} <small>{{ symbole(l.unite) }}</small></p>
                  <p class="sous">{{ l.unite === 'pourcent' ? 'du montant de l\\'opération' : 'par opération' }}</p>
                </header>
                <div class="lignes">
                  <div class="ligne"><b>{{ l.unite === 'pourcent' ? 'Pourcentage' : 'Montant fixe' }}</b><span>Type de tarif</span></div>
                  <div class="ligne">
                    @if (l.aVenir; as hausse) {
                      <b>{{ hausse.valeur | number: '1.0-4' }} {{ symbole(l.unite) }}</b>
                      <span>à partir du {{ hausse.effectifLe | date: 'dd/MM/yyyy' }}</span>
                    } @else {
                      <b>Stable</b><span>Aucune évolution annoncée</span>
                    }
                  </div>
                </div>
                <p class="desc">Tarif public et à jour.</p>
                <a class="souscrire" routerLink="/inscription">Commencer</a>
              </article>
            } @empty {
              <p class="info">Aucun tarif de ce type pour le moment.</p>
            }
            <article class="plan sombre v-anim-t">
              <header>
                <h2 class="nom">Organisations</h2>
                <div class="iso" aria-hidden="true">
                  @for (k of [0, 1, 2]; track k) { <i [style.--k]="k"></i> }
                </div>
                <p class="prix talk" style="color: #fff">Parlons-en</p>
                <p class="sous">Un besoin particulier ?</p>
              </header>
              <div class="lignes">
                <p>Tontines</p>
                <p>Associations et ONG</p>
                <p>Enveloppes budgétaires</p>
                <p>Paiement QR</p>
                <p>Mode marchand</p>
                <p>Catalogue du marchand</p>
              </div>
              <p class="desc">Écrivez-nous, nous vous répondons dès que possible.</p>
              <a class="souscrire" routerLink="/contact">Nous écrire</a>
            </article>
          }
        </div>
      </div>
    </section>
  `,
})
export class VitrineTarifs implements OnInit {
  private readonly api = inject(TarifsPublicsApi);
  protected readonly grille = signal<LigneGrille[] | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly onglet = signal<UniteTarif>('pourcent');
  protected readonly changement = signal(false);
  protected readonly lignes = computed(() => (this.grille() ?? []).filter((l) => l.unite === this.onglet()));

  async ngOnInit(): Promise<void> {
    try {
      this.grille.set(await firstValueFrom(this.api.lire()));
      // Au départ, on montre l'onglet qui contient des tarifs.
      if (!this.lignes().length) this.onglet.set('gnf');
    } catch (e) {
      this.erreur.set(messageDErreur(e));
    }
  }

  protected basculer(): void {
    this.onglet.update((o) => (o === 'pourcent' ? 'gnf' : 'pourcent'));
    // Relance l'animation d'arrivée des cartes à chaque changement.
    this.changement.set(false);
    setTimeout(() => this.changement.set(true));
  }

  // Nombre de losanges empilés : de un à quatre, selon la position de la carte.
  protected couches(i: number): number[] {
    return Array.from({ length: (i % 4) + 1 }, (_, k) => k);
  }

  protected symbole(unite: UniteTarif): string {
    return unite === 'pourcent' ? '%' : 'GNF';
  }
}
