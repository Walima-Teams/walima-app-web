import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AdminShell } from '../../../shared/layout/admin-shell';
import { TableauStore } from '../application/tableau.store';

/** Couche présentation : cartes de chiffres, files à traiter, rapport de nuit. */
@Component({
  selector: 'app-tableau-de-bord-page',
  imports: [AdminShell, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .grille { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem; }
    .carte { background: #fff; border: 1px solid #e3e6ec; border-radius: 0.75rem; padding: 1.1rem 1.25rem; }
    .carte h2 { margin: 0 0 0.5rem; font-size: 0.85rem; font-weight: 600; color: #5b6478; text-transform: uppercase; letter-spacing: 0.03em; }
    .chiffre { font-size: 2rem; font-weight: 700; color: #14213d; line-height: 1.1; }
    .detail { margin-top: 0.4rem; font-size: 0.85rem; color: #5b6478; }
    .alerte .chiffre { color: #b45309; }
    .deux { display: grid; grid-template-columns: 2fr 1fr; gap: 1rem; align-items: start; }
    @media (max-width: 60rem) { .deux { grid-template-columns: 1fr; } }
    ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.9rem; }
    li .ligne { display: flex; justify-content: space-between; margin-bottom: 0.3rem; }
    .piste { height: 0.55rem; background: #eef0f5; border-radius: 1rem; overflow: hidden; }
    .barre { height: 100%; background: #fca311; border-radius: 1rem; }
    .barre.vide { background: #c9ced8; }
    .etat { display: inline-block; padding: 0.2rem 0.65rem; border-radius: 1rem; font-weight: 600; font-size: 0.85rem; }
    .etat.ok { background: #dcfce7; color: #166534; }
    .etat.ecart { background: #fee2e2; color: #991b1b; }
    .erreur { background: #fee2e2; color: #991b1b; padding: 0.75rem 1rem; border-radius: 0.5rem; }
    .vide-msg { color: #5b6478; }
    button.rafraichir { align-self: flex-start; padding: 0.5rem 0.9rem; border: 1px solid #c9ced8; background: #fff; border-radius: 0.5rem; cursor: pointer; }
  `,
  template: `
    <app-admin-shell titre="Tableau de bord">
      @if (store.erreur(); as erreur) {
        <p role="alert" class="erreur">{{ erreur }}</p>
      }

      <button
        type="button"
        class="rafraichir"
        [disabled]="store.charge()"
        (click)="rafraichir()"
      >
        {{ store.charge() ? 'Chargement…' : 'Actualiser' }}
      </button>

      @if (store.stats(); as s) {
        <section class="grille" aria-label="Chiffres clés">
          <article class="carte">
            <h2>Utilisateurs</h2>
            <div class="chiffre">{{ s.totalUsers | number }}</div>
            <div class="detail">{{ s.activeUsers | number }} actifs ({{ store.partActifs() }} %)</div>
          </article>
          <article class="carte" [class.alerte]="s.pendingKycUsers > 0">
            <h2>Identités en attente</h2>
            <div class="chiffre">{{ s.pendingKycUsers | number }}</div>
            <div class="detail">Vérifications KYC à traiter</div>
          </article>
          <article class="carte">
            <h2>Transactions</h2>
            <div class="chiffre">{{ s.totalTransactions | number }}</div>
            <div class="detail">Depuis le lancement</div>
          </article>
          <article class="carte">
            <h2>Groupes</h2>
            <div class="chiffre">{{ s.totalGroups | number }}</div>
            <div class="detail">Tontines et organisations</div>
          </article>
          <article class="carte">
            <h2>Plans d'épargne</h2>
            <div class="chiffre">{{ s.totalSavingsPlans | number }}</div>
            <div class="detail">Tous statuts</div>
          </article>
        </section>
      }

      <div class="deux">
        <section class="carte" aria-labelledby="titre-files">
          <h2 id="titre-files">À traiter ({{ store.totalATraiter() | number }})</h2>
          <ul>
            @for (f of store.files(); track f.cle) {
              <li>
                <div class="ligne">
                  <span>{{ f.libelle }}</span>
                  <strong>{{ f.nombre | number }}</strong>
                </div>
                <div
                  class="piste"
                  role="img"
                  [attr.aria-label]="f.libelle + ' : ' + f.nombre"
                >
                  <div class="barre" [class.vide]="f.nombre === 0" [style.width.%]="f.part"></div>
                </div>
              </li>
            } @empty {
              <li class="vide-msg">Rien à traiter pour le moment.</li>
            }
          </ul>
        </section>

        <section class="carte" aria-labelledby="titre-nuit">
          <h2 id="titre-nuit">Rapport de nuit</h2>
          @if (store.rapportNuit(); as r) {
            <span class="etat" [class.ok]="r.ok" [class.ecart]="!r.ok">
              {{ r.ok ? 'Comptes en règle' : 'Écart détecté' }}
            </span>
            <div class="detail">Contrôle du {{ r.le | date: 'dd/MM/yyyy HH:mm' }}</div>
            @if (!r.ok) {
              <div class="detail">
                {{ r.comptesEnEcart | number }} compte(s) en écart, {{ r.ecartTotal | number }} GNF
              </div>
            }
          } @else {
            <p class="vide-msg">Aucun contrôle enregistré.</p>
          }
        </section>
      </div>
    </app-admin-shell>
  `,
})
export class TableauDeBordPage implements OnInit {
  protected readonly store = inject(TableauStore);

  ngOnInit(): void {
    void this.store.charger();
  }

  protected rafraichir(): void {
    void this.store.charger();
  }
}
