import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminShell } from '../../../shared/layout/admin-shell';
import { TableauStore } from '../application/tableau.store';

/** Couche présentation : chiffres clés, files à traiter par domaine, rapport de nuit. */
@Component({
  selector: 'app-tableau-de-bord-page',
  imports: [AdminShell, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .entete { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .entete p { margin: 0; color: var(--discret); font-size: 0.9rem; }
    /* Bandeau de chiffres clés : une seule carte, cellules séparées par un filet */
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); padding: 0; overflow: hidden; }
    .kpi { display: flex; flex-direction: column; gap: 0.3rem; padding: 1.1rem 1.4rem; border-left: 1px solid var(--bordure); }
    .kpi:first-child { border-left: 0; }
    .kpi h2 { margin: 0; font-size: 0.78rem; font-weight: 600; color: var(--discret); }
    .kpi .valeur { font-size: 1.7rem; font-weight: 700; color: var(--bleu); line-height: 1.15; font-variant-numeric: tabular-nums; }
    .kpi .note { font-size: 0.8rem; color: var(--discret); }
    .kpi.attention .valeur { color: var(--attention); }

    /* Puces de filtre avec compteur */
    .puces { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem; }
    .puce { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.4rem 0.9rem; font-size: 0.85rem; font-weight: 600; color: var(--bleu); background: var(--surface); border: 1px solid var(--bordure); border-radius: 0.6rem; }
    .puce:hover { background: var(--bleu-clair); }
    .puce[aria-pressed='true'] { background: var(--bleu); border-color: var(--bleu); color: #fff; box-shadow: 0 4px 10px rgba(27, 68, 188, 0.25); }
    .puce .nb { padding: 0 0.45rem; border-radius: 1rem; font-size: 0.75rem; background: var(--bleu-clair); color: var(--bleu); }
    .puce[aria-pressed='true'] .nb { background: rgba(255, 255, 255, 0.22); color: #fff; }

    /* Carte prioritaire : la file la plus chargée, en bleu comme le « Top pick » du gabarit */
    .groupe { transition: transform 0.15s, box-shadow 0.15s; }
    .groupe:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(22, 48, 107, 0.1); }
    .groupe.priorite { background: var(--bleu); border-color: var(--bleu); color: #fff; box-shadow: 0 10px 24px rgba(27, 68, 188, 0.3); }
    .groupe.priorite h3, .groupe.priorite li { color: #fff; border-color: rgba(255, 255, 255, 0.2); }
    .groupe.priorite .pastille { background: #fff; color: var(--bleu); }
    .groupe.priorite .piste { background: rgba(255, 255, 255, 0.25); }
    .groupe.priorite .barre { background: #fff; }
    .etiquette { display: inline-block; margin-bottom: 0.5rem; padding: 0.1rem 0.6rem; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; border-radius: 0.4rem; background: #fff; color: var(--bleu); }
    .corps { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 1.5rem; align-items: start; }
    @media (max-width: 64rem) { .corps { grid-template-columns: 1fr; } }
    .groupes { display: grid; grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr)); gap: 1rem; }
    .groupe h3 { margin: 0 0 0.75rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.95rem; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { padding: 0.65rem 0; border-top: 1px solid var(--bordure); }
    li .ligne { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.4rem; font-size: 0.92rem; }
    .piste { height: 0.4rem; background: var(--fond); border-radius: 1rem; overflow: hidden; }
    .barre { height: 100%; background: var(--bleu); border-radius: 1rem; min-width: 0; }
    .barre.zero { background: transparent; }
    .repartition { display: flex; align-items: center; gap: 1.25rem; }
    .anneau { width: 7rem; height: 7rem; border-radius: 50%; display: grid; place-items: center; flex: none; }
    .anneau span { width: 4.9rem; height: 4.9rem; border-radius: 50%; background: var(--surface); display: grid; place-items: center; font-size: 1.35rem; font-weight: 700; color: var(--texte); }
    .legende { display: flex; flex-direction: column; gap: 0.4rem; font-size: 0.88rem; }
    .point { display: inline-block; width: 0.7rem; height: 0.7rem; border-radius: 50%; margin-right: 0.5rem; }
    .colonne { display: flex; flex-direction: column; gap: 1.5rem; }
    .nuit .detail { color: var(--discret); font-size: 0.88rem; margin-top: 0.6rem; }
    .vide { color: var(--discret); margin: 0; }
  `,
  template: `
    <app-admin-shell titre="Tableau de bord">
      <div class="entete">
        <p>Vue d'ensemble de la plateforme et de ce qui attend un traitement.</p>
        <button type="button" class="btn" [disabled]="store.charge()" (click)="rafraichir()">
          {{ store.charge() ? 'Chargement…' : 'Actualiser' }}
        </button>
      </div>

      @if (store.erreur(); as erreur) {
        <p role="alert" class="alerte-erreur">{{ erreur }}</p>
      }

      @if (store.stats(); as s) {
        <section class="panneau kpis" aria-label="Chiffres clés">
          <article class="kpi">
            <h2>Utilisateurs</h2>
            <span class="valeur">{{ s.totalUsers | number }}</span>
            <span class="note">{{ s.activeUsers | number }} actifs</span>
          </article>
          <article class="kpi" [class.attention]="s.pendingKycUsers > 0">
            <h2>Identités en attente</h2>
            <span class="valeur">{{ s.pendingKycUsers | number }}</span>
            <span class="note">Vérifications KYC</span>
          </article>
          <article class="kpi">
            <h2>Transactions</h2>
            <span class="valeur">{{ s.totalTransactions | number }}</span>
            <span class="note">Depuis le lancement</span>
          </article>
          <article class="kpi">
            <h2>Groupes</h2>
            <span class="valeur">{{ s.totalGroups | number }}</span>
            <span class="note">Tontines et organisations</span>
          </article>
          <article class="kpi">
            <h2>Plans d'épargne</h2>
            <span class="valeur">{{ s.totalSavingsPlans | number }}</span>
            <span class="note">Tous statuts</span>
          </article>
        </section>
      }

      <div class="corps">
        <section aria-labelledby="titre-files">
          <h2 id="titre-files" style="margin: 0 0 1rem; font-size: 1.05rem">
            À traiter
            <span class="pastille" [class.attention]="store.totalATraiter() > 0" [class.ok]="store.totalATraiter() === 0">
              {{ store.totalATraiter() | number }}
            </span>
          </h2>
          @if (store.groupes().length > 1) {
            <div class="puces" role="group" aria-label="Filtrer par domaine">
              <button type="button" class="puce" [attr.aria-pressed]="filtre() === ''" (click)="filtre.set('')">
                Tous <span class="nb">{{ store.totalATraiter() | number }}</span>
              </button>
              @for (g of store.groupes(); track g.titre) {
                <button
                  type="button"
                  class="puce"
                  [attr.aria-pressed]="filtre() === g.titre"
                  (click)="filtre.set(g.titre)"
                >
                  {{ g.titre }} <span class="nb">{{ g.total | number }}</span>
                </button>
              }
            </div>
          }
          <div class="groupes">
            @for (g of visibles(); track g.titre) {
              <article class="panneau groupe" [class.priorite]="g.titre === prioritaire()">
                @if (g.titre === prioritaire()) {
                  <span class="etiquette">Priorité</span>
                }
                <h3>
                  {{ g.titre }}
                  <span class="pastille" [class.attention]="g.total > 0" [class.neutre]="g.total === 0">
                    {{ g.total | number }}
                  </span>
                </h3>
                <ul>
                  @for (f of g.items; track f.cle) {
                    <li>
                      <div class="ligne">
                        <span>{{ f.libelle }}</span>
                        <strong>{{ f.nombre | number }}</strong>
                      </div>
                      <div class="piste" role="img" [attr.aria-label]="f.libelle + ' : ' + f.nombre">
                        <div class="barre" [class.zero]="f.nombre === 0" [style.width.%]="f.part"></div>
                      </div>
                    </li>
                  }
                </ul>
              </article>
            } @empty {
              <p class="panneau vide">Rien à traiter pour le moment.</p>
            }
          </div>
        </section>

        <div class="colonne">
          @if (store.stats(); as s) {
            <section class="panneau" aria-labelledby="titre-actifs">
              <h2 id="titre-actifs">Comptes actifs</h2>
              <div class="repartition">
                <div
                  class="anneau"
                  role="img"
                  [attr.aria-label]="store.partActifs() + ' % de comptes actifs'"
                  [style.background]="
                    'conic-gradient(var(--bleu) ' + store.partActifs() + '%, var(--bleu-clair) 0)'
                  "
                >
                  <span>{{ store.partActifs() }} %</span>
                </div>
                <div class="legende">
                  <span><i class="point" style="background: var(--bleu)"></i>Actifs : {{ s.activeUsers | number }}</span>
                  <span>
                    <i class="point" style="background: var(--bleu-clair)"></i>Autres :
                    {{ s.totalUsers - s.activeUsers | number }}
                  </span>
                </div>
              </div>
            </section>
          }

          <section class="panneau nuit" aria-labelledby="titre-nuit">
            <h2 id="titre-nuit">Rapport de nuit</h2>
            @if (store.rapportNuit(); as r) {
              <span class="pastille" [class.ok]="r.ok" [class.danger]="!r.ok">
                {{ r.ok ? 'Comptes en règle' : 'Écart détecté' }}
              </span>
              <div class="detail">Contrôle du {{ r.le | date: 'dd/MM/yyyy à HH:mm' }}</div>
              @if (!r.ok) {
                <div class="detail">
                  {{ r.comptesEnEcart | number }} compte(s) en écart,
                  {{ r.ecartTotal | number }} GNF
                </div>
              }
            } @else {
              <p class="vide">Aucun contrôle enregistré.</p>
            }
          </section>
        </div>
      </div>
    </app-admin-shell>
  `,
})
export class TableauDeBordPage implements OnInit {
  protected readonly store = inject(TableauStore);
  /** Titre du domaine filtré ; vide = tous. */
  protected readonly filtre = signal('');
  protected readonly visibles = computed(() =>
    this.store.groupes().filter((g) => !this.filtre() || g.titre === this.filtre()),
  );
  /** La file la plus chargée (si elle n'est pas vide) est mise en avant, sauf si une seule carte est affichée. */
  protected readonly prioritaire = computed(() => {
    const gs = this.store.groupes();
    if (gs.length < 2 || this.filtre()) return '';
    const max = gs.reduce((a, g) => (g.total > a.total ? g : a), gs[0]);
    return max.total > 0 ? max.titre : '';
  });

  ngOnInit(): void {
    void this.store.charger();
  }

  protected rafraichir(): void {
    void this.store.charger();
  }
}
