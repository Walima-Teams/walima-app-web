import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { AdminShell } from '../../../shared/layout/admin-shell';
import { toasterRetours } from '../../../shared/retours';
import { AssociationsAdminStore } from '../application/associations-admin.store';
import { ROLES_DU_BUREAU } from '../data-access/association.api';

/** Côté agent : comparer le PV au bureau, trancher chaque pièce, accorder un plafond au-delà de 50 M. */
@Component({
  selector: 'app-associations-admin-page',
  imports: [AdminShell, DatePipe, DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .piece + .piece { margin-top: 1.25rem; padding-top: 1.25rem; border-top: 1px solid var(--bordure); }
    .piece h3 { margin: 0 0 .25rem; font-size: 1rem; }
    .piece p, .piece ul { margin: .25rem 0; }
    .doux { color: var(--discret); font-size: .9rem; }
    .rangee { display: flex; flex-wrap: wrap; align-items: end; gap: .6rem; margin-top: .75rem; }
    .rangee label { display: grid; gap: .25rem; font-size: .85rem; }
    .rangee input { max-width: 100%; box-sizing: border-box; }
    .defile { overflow-x: auto; }
  `,
  template: `
    <app-admin-shell titre="Associations">
      <section class="panneau" aria-labelledby="titre-pieces">
        <h2 id="titre-pieces">Pièces à valider</h2>
        @for (p of store.pieces(); track p.id) {
          <article class="piece">
            <h3>{{ p.association!.nom }} : {{ p.libelle }}</h3>
            <p class="doux">Envoyé le {{ p.envoyeLe | date: 'dd/MM/yyyy HH:mm' }} par {{ p.fullName || 'inconnu' }} ({{ p.phoneNumber }})</p>
            <p>Bureau dans l'application, à comparer au document :</p>
            <ul>
              @for (b of p.association!.bureau; track $index) { <li>{{ roles[b.role] }} : <strong>{{ b.nom }}</strong></li> }
            </ul>
            <div class="rangee">
              @if (p.recto) { <a class="btn" [href]="p.recto" target="_blank" rel="noopener">Ouvrir la première page</a> }
              @else { <span class="pastille danger">Document illisible</span> }
              @if (p.verso) { <a class="btn" [href]="p.verso" target="_blank" rel="noopener">Ouvrir la deuxième page</a> }
            </div>
            <div class="rangee">
              <label>Valable jusqu'au (si écrit sur la pièce)<input #expire type="date" /></label>
              <button type="button" class="btn btn-primaire" [disabled]="store.occupe() || !p.recto" (click)="store.valider(p.id, expire.value)">Valider</button>
              <label>Motif du refus<input #motif type="text" maxlength="300" /></label>
              <button type="button" class="btn" [disabled]="store.occupe()" (click)="store.refuser(p.id, motif.value)">Refuser</button>
            </div>
          </article>
        } @empty {
          <p class="doux">{{ store.pieces() ? 'Aucune pièce à valider.' : 'Chargement…' }}</p>
        }
        <div class="rangee">
          <button type="button" class="btn" [disabled]="store.occupe()" (click)="store.charger()">Actualiser</button>
          <span class="doux">Les documents s'ouvrent pendant 5 minutes ; ensuite, actualisez.</span>
        </div>
      </section>

      <section class="panneau" aria-labelledby="titre-plafonds">
        <h2 id="titre-plafonds">Plafonds des associations déclarées</h2>
        <div class="defile">
          <table class="tableau">
            <thead>
              <tr>
                <th scope="col">Association</th>
                <th scope="col" class="num">Sorti ce mois-ci</th>
                <th scope="col" class="num">Plafond mensuel</th>
                <th scope="col">Nouveau plafond</th>
              </tr>
            </thead>
            <tbody>
              @for (a of store.declarees(); track a.id) {
                <tr>
                  <th scope="row">{{ a.nom }}</th>
                  <td class="num">{{ a.utilise | number: '1.0-0' }} GNF</td>
                  <td class="num">{{ a.plafond | number: '1.0-0' }} GNF</td>
                  <td>
                    <div class="rangee" style="margin: 0">
                      <input #plafond type="number" min="50000000" step="1000000" placeholder="GNF" [attr.aria-label]="'Nouveau plafond de ' + a.nom" />
                      <input #raison type="text" maxlength="300" placeholder="Motif" [attr.aria-label]="'Motif pour ' + a.nom" />
                      <button type="button" class="btn btn-primaire" [disabled]="store.occupe()" (click)="accorder(a.id, plafond, raison)">Accorder</button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="doux">{{ store.declarees() ? 'Aucune association déclarée.' : 'Chargement…' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </app-admin-shell>
  `,
})
export class AssociationsAdminPage implements OnInit {
  protected readonly store = inject(AssociationsAdminStore);
  protected readonly roles = ROLES_DU_BUREAU;

  constructor() {
    toasterRetours(this.store.erreur, this.store.info);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected async accorder(id: string, plafond: HTMLInputElement, motif: HTMLInputElement): Promise<void> {
    if (await this.store.accorder(id, plafond.valueAsNumber, motif.value)) plafond.value = motif.value = '';
  }
}
