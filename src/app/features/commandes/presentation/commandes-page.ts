import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { toasterRetours } from '../../../shared/retours';
import { SuiviLivraison } from '../../commande-publique/data-access/commande.api';
import { CommandesStore } from '../application/commandes.store';
import { CommandeMarchand } from '../data-access/commandes.api';

type Severite = 'success' | 'info' | 'warn' | 'secondary';

const SUIVIS: Record<SuiviLivraison, { texte: string; severite: Severite }> = {
  a_livrer: { texte: 'À livrer', severite: 'warn' },
  en_livraison: { texte: 'En livraison', severite: 'info' },
  livree: { texte: 'Livrée', severite: 'success' },
};

/** 28.24c : commandes payées de la boutique en ligne, avec leur suivi (la livraison se règle dans Mon commerce, 35.8). */
@Component({
  selector: 'app-commandes-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, TagModule],
  styles: `
    .cmd-adresse { min-width: 14rem; max-width: 22rem; white-space: normal; overflow-wrap: anywhere; }
    .cmd-produits { margin: 0; padding-left: 1rem; }
    .cmd-suivi { white-space: nowrap; }
    .cmd-mobile { display: none; }
    /* La liste suit la place réelle de la carte (menu ouvert ou non), pas la largeur de l'écran. */
    .cmd-liste { container-type: inline-size; overflow-x: auto; }
    @container (max-width: 52rem) {
      /* Une commande = une fiche : étiquette au-dessus de chaque valeur, livraison sur toute la largeur. */
      .wl-tableau thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .wl-tableau tbody, .wl-tableau tr { display: block; }
      .wl-tableau tr { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: .6rem 1.25rem; padding: 1rem 0; border-bottom: 1px solid var(--wl-bordure); }
      .wl-tableau td { display: block; padding: 0; border: 0; text-align: left !important; min-width: 0; }
      .wl-tableau td::before { content: attr(data-etiquette); display: block; margin-bottom: .15rem; font-size: .72rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--wl-texte-doux); }
      .cmd-adresse { grid-column: 1 / -1; max-width: none; min-width: 0; }
      .cmd-mobile { display: inline; }
      .cmd-suivi { white-space: normal; }
    }
  `,
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Commandes</h1>
        <p class="wl-page-sous">Les commandes payées sur votre boutique en ligne. Votre livraison se règle dans Mon commerce.</p>
      </header>

      <section class="wl-carte" aria-labelledby="titre-commandes">
        <h2 class="wl-carte-titre" id="titre-commandes">Commandes payées</h2>
        @if (store.page(); as p) {
          @if (!p.total) {
            <p class="wl-vide">Aucune commande payée pour l'instant. Partagez le lien de votre boutique (Mon catalogue).</p>
          } @else {
            <div class="cmd-liste">
              <table class="wl-tableau">
                <thead>
                  <tr>
                    <th scope="col">Payée le</th>
                    <th scope="col">Client</th>
                    <th scope="col">Produits</th>
                    <th scope="col">Livraison</th>
                    <th scope="col" style="text-align: right">Montant (GNF)</th>
                    <th scope="col">Suivi</th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of p.commandes; track c.id) {
                    <tr>
                      <td data-etiquette="Payée le"><div>{{ c.payeeLe | date: 'dd/MM/yyyy HH:mm' }}</div></td>
                      <td data-etiquette="Client"><div>{{ c.nomClient }}<br /><a [href]="'tel:' + c.telephoneClient">{{ c.telephoneClient }}</a>
                        @if (c.nomDestinataire) {
                          <br /><strong>Pour {{ c.nomDestinataire }}</strong><br /><a [href]="'tel:' + c.telephoneDestinataire">{{ c.telephoneDestinataire }}</a>
                        }
                      </div></td>
                      <td data-etiquette="Produits">
                        <ul class="cmd-produits">
                          @for (l of c.lignes; track $index) { <li>{{ l.quantite }} × {{ l.nom }}@if (l.variante) { ({{ l.variante }})}</li> }
                        </ul>
                      </td>
                      <td class="cmd-adresse" data-etiquette="Livraison">
                        <div>
                          @if (c.mode === 'livraison') {
                            <strong>{{ c.zoneLivraison }}</strong> · {{ c.fraisLivraison ? (c.fraisLivraison | number: '1.0-0') + ' GNF' : 'offerte' }}<br />
                            {{ c.adresseLivraison }}
                          } @else {
                            Retrait au commerce
                          }
                        </div>
                      </td>
                      <td style="text-align: right" data-etiquette="Montant"><div>{{ c.montant | number: '1.0-0' }}<span class="cmd-mobile"> GNF</span></div></td>
                      <td class="cmd-suivi" data-etiquette="Suivi"><div>
                        @if (c.suivi; as s) {
                          <p-tag [value]="suivis[s].texte" [severity]="suivis[s].severite" />
                          @if (suivant(c); as n) {
                            <div style="margin-top: .5rem">
                              <button pButton type="button" size="small" [label]="n.libelle" [disabled]="store.occupe()"
                                      [attr.aria-label]="n.libelle + ' : commande ' + c.reference" (click)="store.avancer(c.id, n.suivi)"></button>
                            </div>
                          }
                        } @else {
                          <p-tag value="Retrait" severity="secondary" />
                        }
                      </div></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="wl-actions" role="navigation" aria-label="Pagination">
              <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Précédent"
                      [disabled]="store.occupe() || p.page <= 1" (click)="store.aller(p.page - 1)"></button>
              <span class="wl-doux" role="status">Page {{ p.page }} sur {{ store.pages() }}</span>
              <button pButton type="button" size="small" severity="secondary" [outlined]="true" label="Suivant"
                      [disabled]="store.occupe() || p.page >= store.pages()" (click)="store.aller(p.page + 1)"></button>
            </div>
          }
        } @else {
          <p class="wl-doux" role="status">Chargement…</p>
        }
      </section>
    </div>
  `,
})
export class CommandesPage implements OnInit {
  protected readonly store = inject(CommandesStore);
  protected readonly suivis = SUIVIS;

  constructor() {
    toasterRetours(this.store.erreur, this.store.info);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected suivant(c: CommandeMarchand): { suivi: 'en_livraison' | 'livree'; libelle: string } | null {
    if (c.suivi === 'a_livrer') return { suivi: 'en_livraison', libelle: 'Partie en livraison' };
    if (c.suivi === 'en_livraison') return { suivi: 'livree', libelle: 'Marquer livrée' };
    return null;
  }
}
