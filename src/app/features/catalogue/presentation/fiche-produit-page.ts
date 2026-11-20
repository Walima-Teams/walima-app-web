import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { annoncer, toasterRetours } from '../../../shared/retours';
import {
  CARACTERISTIQUES_MAX,
  CatalogueStore,
  NOTE_MAX,
  POINTS_FORTS_MAX,
  SaisieFiche,
  champsFiche,
  champsVariantes,
  libelleVariante,
} from '../application/catalogue.store';
import { Caracteristique, Remise } from '../data-access/catalogue.api';
import { EditeurPhotos, PhotoPanneau, libererApercus, photosAEditer, photosAEnregistrer } from './editeur-photos';
import { EditeurVariantes, empreinteVariantes, libererVariantes, variantesAEditer, variantesAEnregistrer } from './editeur-variantes';

const ZONE = 'Africa/Conakry';
const fmtJour = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: ZONE });
const fmtHeure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: ZONE });
const fmtMoisCourt = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: 'UTC' });
const fmtMoisLong = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
/** `toLocaleString` met des espaces fines insécables : un espace simple se lit partout. */
const gnf = (n: number) => n.toLocaleString('fr-FR').replace(/[  ]/g, ' ');

/** Une carte « Rappels » : commande payée ou note du marchand, mêlées par date. */
interface Rappel {
  cle: string;
  type: 'commande' | 'note';
  texte: string;
  date: Date;
  noteId: string | null;
}

/** Fiche d'un produit côté marchand (28.22c) : photos, informations, ventes des 6 derniers mois, rappels ; tout se modifie sur place. */
@Component({
  selector: 'app-fiche-produit-page',
  imports: [DecimalPipe, FormsModule, RouterLink, EditeurPhotos, EditeurVariantes, ButtonModule, ConfirmDialogModule, InputTextModule, SelectModule, TextareaModule],
  providers: [ConfirmationService],
  template: `
    <div class="wl-page">
      <header>
        <nav class="fp-ariane" aria-label="Fil d’Ariane">
          <button type="button" class="fp-retour" aria-label="Retour au catalogue" (click)="retour()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <ol>
            <li><a routerLink="/espace/catalogue">Produits</a></li>
            <li aria-current="page">Détail du produit</li>
          </ol>
        </nav>
        <h1 class="wl-page-titre">Détail du produit</h1>
      </header>

      @if (store.fiche(); as f) {
        <div class="fp-grille">
          <section class="wl-carte fp-produit" aria-label="Le produit">
            @if (edition()) {
              <form class="wl-formulaire" (submit)="enregistrer($event)">
                <app-editeur-photos [(photos)]="photos" />
                <div class="fp-deux">
                  <label class="wl-champ">
                    <span class="wl-label">Nom du produit</span>
                    <input pInputText name="nom" maxlength="80" autocomplete="off" [ngModel]="nom()" (ngModelChange)="nom.set($event)" />
                  </label>
                  <div class="wl-champ">
                    <span class="wl-label" id="fp-lib-cat">Catégorie</span>
                    <p-select [options]="store.categories()" optionLabel="nom" optionValue="id" name="categorie" placeholder="Sans catégorie" [showClear]="true"
                              ariaLabelledBy="fp-lib-cat" appendTo="body" [ngModel]="categorieId()" (ngModelChange)="categorieId.set($event ?? null)" />
                  </div>
                  <label class="wl-champ">
                    <span class="wl-label">Prix (GNF)</span>
                    <input pInputText name="prix" type="number" min="1" max="1000000000" step="1" inputmode="numeric" [ngModel]="prix()" (ngModelChange)="prix.set($event ?? '')" />
                    @if (prixSaisi(); as n) { <span class="wl-aide">{{ n | number: '1.0-0' }} GNF : {{ lettres(n) }}</span> }
                  </label>
                  @if (!variantes().stockParVariante) {
                    <label class="wl-champ">
                      <span class="wl-label">Unités en stock</span>
                      <input pInputText name="stock" type="number" min="0" max="1000000" step="1" inputmode="numeric" [ngModel]="stock()" (ngModelChange)="stock.set($event ?? '')" />
                      <span class="wl-aide">Vide = stock non suivi. À zéro, vos clients ne peuvent plus commander.</span>
                    </label>
                  }
                  <div class="wl-champ">
                    <span class="wl-label" id="fp-lib-remise">Remise</span>
                    <p-select [options]="typesRemise" optionLabel="label" optionValue="value" name="remiseType" ariaLabelledBy="fp-lib-remise" appendTo="body"
                              [ngModel]="remiseType()" (ngModelChange)="remiseType.set($event)" />
                  </div>
                  @if (remiseType() !== 'aucune') {
                    <label class="wl-champ">
                      <span class="wl-label">{{ remiseType() === 'pourcentage' ? 'Remise (%)' : 'Remise (GNF)' }}</span>
                      <input pInputText name="remiseValeur" type="number" min="1" step="1" inputmode="numeric" [ngModel]="remiseValeur()" (ngModelChange)="remiseValeur.set($event ?? '')" />
                      <span class="wl-aide">Le prix payé par le client est calculé à l’enregistrement.</span>
                    </label>
                  }
                </div>
                <label class="wl-champ">
                  <span class="wl-label">À propos (description)</span>
                  <textarea pTextarea name="description" rows="4" maxlength="500" [ngModel]="description()" (ngModelChange)="description.set($event)"></textarea>
                  <span class="wl-aide fp-compteur">{{ description().length }} / 500</span>
                </label>
                <fieldset class="fp-groupe">
                  <legend class="wl-label">Caractéristiques ({{ caracteristiques().length }} sur {{ caracMax }})</legend>
                  <span class="wl-aide">Exemples : Poids, 1 kg ; Origine, Kindia ; Couleur, Rouge.</span>
                  @for (k of caracteristiques(); track $index; let i = $index) {
                    <div class="fp-paire">
                      <input pInputText maxlength="30" placeholder="Libellé" [attr.aria-label]="'Libellé de la caractéristique ' + (i + 1)" [value]="k.libelle" (input)="changerCarac(i, 'libelle', $event)" />
                      <input pInputText maxlength="60" placeholder="Valeur" [attr.aria-label]="'Valeur de la caractéristique ' + (i + 1)" [value]="k.valeur" (input)="changerCarac(i, 'valeur', $event)" />
                      <button type="button" class="fp-icone-btn" [attr.aria-label]="'Retirer la caractéristique ' + (i + 1)" (click)="retirerCarac(i)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                      </button>
                    </div>
                  }
                  @if (caracteristiques().length < caracMax) {
                    <button type="button" class="fp-lien" (click)="caracteristiques.set([...caracteristiques(), { libelle: '', valeur: '' }])">Ajouter une caractéristique</button>
                  }
                </fieldset>
                <h3 class="fp-sous-titre">Tailles et couleurs</h3>
                <app-editeur-variantes [(saisie)]="variantes" [prixProduit]="prixSaisi()" />
                <div class="wl-actions fp-pied">
                  <button pButton type="button" severity="secondary" [outlined]="true" label="Annuler" [disabled]="store.occupe()" (click)="annuler()"></button>
                  <button pButton type="submit" label="Enregistrer" [loading]="store.occupe()" [disabled]="store.occupe()"></button>
                </div>
              </form>
            } @else {
              <div class="fp-photo">
                @if (f.photos[vue()]?.url; as url) {
                  <img [src]="url" [alt]="f.nom" (error)="masquer($event)" />
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>
                }
              </div>
              @if (f.photos.length > 1) {
                <div class="fp-vignettes" role="group" aria-label="Photos du produit">
                  @for (ph of f.photos; track ph.cle; let i = $index) {
                    <button type="button" [attr.aria-pressed]="vue() === i" [attr.aria-label]="'Voir la photo ' + (i + 1)" (click)="vue.set(i)">
                      @if (ph.url) { <img [src]="ph.url" alt="" (error)="masquer($event)" /> }
                    </button>
                  }
                </div>
              }
              <div class="fp-tete">
                <div>
                  <p class="wl-etiquette">{{ nomCategorie() ?? 'Sans catégorie' }}</p>
                  <h2 class="fp-nom">{{ f.nom }}</h2>
                  <p class="fp-etat">
                    @if (!f.active) { <span class="wl-badge wl-badge-attention">Retiré du catalogue</span> }
                    @if (f.enRupture ?? f.stock === 0) {
                      <span class="wl-badge wl-badge-danger">En rupture</span>
                    } @else {
                      <span class="wl-badge wl-badge-ok">Disponible</span>
                    }
                    @if (f.stockParVariante) {
                      <span class="fp-unites">Stock compté par variante</span>
                    } @else {
                      <span class="fp-unites">{{ f.stock === null ? 'Stock non suivi' : (f.stock | number: '1.0-0') + (f.stock > 1 ? ' unités' : ' unité') }}</span>
                    }
                  </p>
                </div>
                <div class="fp-prix">
                  @if (f.remise) {
                    <span class="fp-ancien"><s>{{ f.prix | number: '1.0-0' }} GNF</s> <span class="wl-badge wl-badge-attention">{{ libelleRemise(f.remise) }}</span></span>
                  }
                  <strong>{{ f.prixRemise | number: '1.0-0' }} GNF</strong>
                  <span class="fp-lettres">{{ lettres(f.prixRemise) }}</span>
                </div>
              </div>
              <div class="wl-actions">
                <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="store.occupe()" (click)="modifier()">
                  <svg class="fp-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                  <span>Modifier</span>
                </button>
                @if (f.active) {
                  <button type="button" class="fp-icone-btn fp-corbeille" aria-label="Retirer du catalogue" title="Retirer du catalogue" [disabled]="store.occupe()" (click)="retirer()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>
                  </button>
                } @else {
                  <button pButton type="button" label="Remettre au catalogue" [disabled]="store.occupe()" (click)="remettre()"></button>
                }
              </div>
              <h3 class="fp-sous-titre">À propos</h3>
              <p class="fp-texte">{{ f.description || 'Aucune description. Ajoutez-en une avec « Modifier ».' }}</p>
              <h3 class="fp-sous-titre">Caractéristiques</h3>
              @if (f.caracteristiques.length) {
                <ul class="fp-caracs">
                  @for (k of f.caracteristiques; track $index) {
                    <li>
                      <span class="fp-pastille" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r="1"/></svg></span>
                      <span><span class="fp-lib">{{ k.libelle }}</span><strong>{{ k.valeur }}</strong></span>
                    </li>
                  }
                </ul>
              } @else {
                <p class="wl-vide">Aucune caractéristique. Ajoutez-en (poids, origine, taille…) avec « Modifier ».</p>
              }
              <h3 class="fp-sous-titre">Tailles et couleurs</h3>
              @if (f.tailles?.length || f.couleurs?.length) {
                @if (f.tailles?.length) {
                  <ul class="fp-variantes" aria-label="Tailles">
                    @for (t of f.tailles; track t.id) {
                      <li [class.fp-desactivee]="!t.active">{{ t.nom }}@if (!t.active) { <span class="fp-sr"> (désactivée)</span> }</li>
                    }
                  </ul>
                }
                @if (f.couleurs?.length) {
                  <ul class="fp-variantes" aria-label="Couleurs">
                    @for (c of f.couleurs; track c.id) {
                      <li [class.fp-desactivee]="!c.active">
                        <span class="fp-rond" [class.fp-imprime]="!c.teinte && !c.photos[0]?.url" [style.background-color]="c.teinte"
                              [style.background-image]="!c.teinte && c.photos[0]?.url ? 'url(' + c.photos[0].url + ')' : null" aria-hidden="true"></span>
                        {{ c.nom }}@if (c.photos.length) { <span class="fp-nb">({{ c.photos.length }} photo{{ c.photos.length > 1 ? 's' : '' }})</span> }@if (!c.active) { <span class="fp-sr"> (désactivée)</span> }
                      </li>
                    }
                  </ul>
                }
                @if (f.prixParVariante || f.stockParVariante) {
                  <table class="fp-table">
                    <thead>
                      <tr>
                        <th scope="col">Variante</th>
                        @if (f.prixParVariante) { <th scope="col">Prix</th> }
                        @if (f.stockParVariante) { <th scope="col">Stock</th> }
                      </tr>
                    </thead>
                    <tbody>
                      @for (v of lignesVariantes(); track v.id) {
                        <tr [class.fp-desactivee]="!v.disponible">
                          <th scope="row">{{ v.libelle }}</th>
                          @if (f.prixParVariante) { <td>{{ v.prix | number: '1.0-0' }} GNF</td> }
                          @if (f.stockParVariante) { <td>{{ v.stock === null ? 'Illimité' : (v.stock | number: '1.0-0') }}</td> }
                        </tr>
                      }
                    </tbody>
                  </table>
                }
              } @else {
                <p class="wl-vide">Aucune taille ni couleur. Ajoutez-en avec « Modifier ».</p>
              }
            }
          </section>

          <div class="fp-cote">
            <section class="wl-carte" aria-labelledby="fp-t-activite">
              <div class="wl-ligne">
                <h2 class="wl-carte-titre" id="fp-t-activite">Activité</h2>
                <span class="fp-periode">6 derniers mois</span>
              </div>
              <div class="fp-mesures" role="group" aria-label="Afficher">
                <button type="button" [attr.aria-pressed]="mesure() === 'montant'" (click)="mesure.set('montant')">Montant (GNF)</button>
                <button type="button" [attr.aria-pressed]="mesure() === 'unites'" (click)="mesure.set('unites')">Unités</button>
              </div>
              @if (mesure() === 'montant') {
                <p class="fp-total">{{ f.statistiques.montant | number: '1.0-0' }} GNF</p>
                <p class="fp-lettres">{{ lettres(f.statistiques.montant) }}, commandes payées</p>
              } @else {
                <p class="fp-total">{{ f.statistiques.unites | number: '1.0-0' }} {{ f.statistiques.unites > 1 ? 'unités' : 'unité' }}</p>
                <p class="fp-lettres">vendues, commandes payées</p>
              }
              <div class="fp-courbe">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <defs><linearGradient id="fp-aire" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4F7BFF" stop-opacity=".28"/><stop offset="1" stop-color="#4F7BFF" stop-opacity="0"/></linearGradient></defs>
                  <path [attr.d]="courbe().aire" fill="url(#fp-aire)" />
                  <path [attr.d]="courbe().ligne" fill="none" stroke="#1B44BC" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
                </svg>
                @for (p of courbe().points; track p.mois; let i = $index) {
                  <button type="button" class="fp-point" [class.fp-actif]="survol() === i" [style.left.%]="p.x" [style.top.%]="p.y" [attr.aria-label]="p.aria"
                          (mouseenter)="survol.set(i)" (mouseleave)="survol.set(null)" (focus)="survol.set(i)" (blur)="survol.set(null)"></button>
                  @if (survol() === i) {
                    <span class="fp-bulle" [class.fp-bulle-g]="p.x > 70" [class.fp-bulle-d]="p.x < 30" [style.left.%]="p.x" [style.top.%]="p.y" role="status">{{ p.bulle }}</span>
                  }
                }
              </div>
              <ol class="fp-mois" aria-hidden="true">
                @for (p of courbe().points; track p.mois) { <li>{{ p.court }}</li> }
              </ol>
            </section>

            <section class="wl-carte" aria-labelledby="fp-t-forts">
              <h2 class="wl-carte-titre" id="fp-t-forts">Points forts</h2>
              @if (edition()) {
                <div class="fp-groupe">
                  @for (pf of pointsForts(); track $index; let i = $index) {
                    <div class="fp-paire fp-paire-1">
                      <input pInputText maxlength="80" [attr.aria-label]="'Point fort ' + (i + 1)" [value]="pf" (input)="changerPointFort(i, $event)" />
                      <button type="button" class="fp-icone-btn" [attr.aria-label]="'Retirer le point fort ' + (i + 1)" (click)="retirerPointFort(i)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                      </button>
                    </div>
                  }
                  @if (pointsForts().length < fortsMax) {
                    <button type="button" class="fp-lien" (click)="pointsForts.set([...pointsForts(), ''])">Ajouter un point fort</button>
                  }
                  <span class="wl-aide">Une phrase courte chacun (80 caractères au plus), enregistrée avec le produit.</span>
                </div>
              } @else if (f.pointsForts.length) {
                <ul class="fp-forts">
                  @for (pf of f.pointsForts; track $index) {
                    <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>{{ pf }}</li>
                  }
                </ul>
              } @else {
                <p class="wl-vide">Aucun point fort. Ajoutez-en avec « Modifier ».</p>
              }
            </section>

            <section class="wl-carte" aria-labelledby="fp-t-rappels">
              <div class="wl-ligne">
                <h2 class="wl-carte-titre" id="fp-t-rappels">Rappels</h2>
                @if (rappels().length > 4) {
                  <button type="button" class="fp-lien" [attr.aria-expanded]="toutVoir()" (click)="toutVoir.set(!toutVoir())">{{ toutVoir() ? 'Voir moins' : 'Tout voir' }}</button>
                }
              </div>
              @if (rappels().length) {
                <ul class="fp-rappels">
                  @for (r of rappelsVus(); track r.cle) {
                    <li>
                      <span class="fp-pastille" aria-hidden="true">
                        @if (r.type === 'note') {
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>
                        } @else {
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/></svg>
                        }
                      </span>
                      <span class="fp-rappel-texte">{{ r.texte }}</span>
                      <span class="fp-quand">{{ jour(r.date) }} · {{ heure(r.date) }}</span>
                      @if (r.noteId; as id) {
                        <button type="button" class="fp-icone-btn fp-suppr" aria-label="Supprimer ce rappel" [disabled]="store.occupe()" (click)="supprimerNote(id)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                        </button>
                      }
                    </li>
                  }
                </ul>
              } @else {
                <p class="wl-vide">Aucune commande payée ni rappel pour ce produit.</p>
              }
              <form class="fp-note" (submit)="ajouterNote($event)">
                <label class="wl-champ">
                  <span class="wl-label">Nouveau rappel</span>
                  <input pInputText name="noteTexte" [maxlength]="noteMax" placeholder="Ex. Recommander 20 sacs" [ngModel]="noteTexte()" (ngModelChange)="noteTexte.set($event)" />
                </label>
                <label class="wl-champ">
                  <span class="wl-label">Date et heure</span>
                  <input pInputText name="noteQuand" type="datetime-local" [ngModel]="noteQuand()" (ngModelChange)="noteQuand.set($event ?? '')" />
                </label>
                <button pButton type="submit" label="Ajouter" [disabled]="store.occupe()"></button>
              </form>
            </section>
          </div>
        </div>
      } @else if (store.occupe()) {
        <p class="wl-vide" role="status">Chargement de la fiche…</p>
      } @else {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Fiche indisponible</h2>
          <p class="wl-doux">Ce produit est introuvable ou la connexion a coupé.</p>
          <div class="wl-actions">
            <button pButton type="button" label="Réessayer" (click)="charger()"></button>
            <a pButton routerLink="/espace/catalogue" severity="secondary" [outlined]="true" label="Retour au catalogue"></a>
          </div>
        </section>
      }
    </div>
    <p-confirmdialog />
  `,
  styles: `
    .fp-ariane { display: flex; align-items: center; gap: .75rem; margin-bottom: .75rem; font-size: .875rem; }
    .fp-ariane ol { display: flex; flex-wrap: wrap; gap: .4rem; margin: 0; padding: 0; list-style: none; color: rgb(255 255 255 / .75); }
    .fp-ariane li + li::before { content: '›'; margin-right: .4rem; }
    .fp-ariane a { color: #fff; font-weight: 600; text-decoration: none; }
    .fp-ariane a:hover { text-decoration: underline; }
    .fp-retour { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; color: #fff; background: transparent; border: 2px solid rgb(255 255 255 / .5); border-radius: 999px; cursor: pointer; transition: background .2s; }
    .fp-retour:hover { background: rgb(255 255 255 / .12); }
    .fp-retour svg { width: 1.1rem; height: 1.1rem; }

    .fp-grille { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 1.25rem; align-items: start; }
    .fp-cote { display: grid; gap: 1.25rem; min-width: 0; }
    .fp-produit { display: grid; gap: 1rem; min-width: 0; }
    .fp-photo { display: grid; place-items: center; aspect-ratio: 4 / 3; overflow: hidden; color: var(--wl-discret); background: var(--wl-surface); border: 1px solid var(--wl-bordure); border-radius: 1rem; }
    .fp-photo img { width: 100%; height: 100%; object-fit: contain; }
    .fp-photo svg { width: 3rem; height: 3rem; }
    .fp-vignettes { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.5rem, 1fr)); gap: .6rem; }
    .fp-vignettes button { aspect-ratio: 1; padding: 0; overflow: hidden; background: var(--wl-fond-2); border: 2px solid transparent; border-radius: .75rem; cursor: pointer; }
    .fp-vignettes button[aria-pressed='true'] { border-color: var(--wl-bleu); }
    .fp-vignettes img { width: 100%; height: 100%; object-fit: cover; }
    .fp-tete { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1rem; }
    .fp-nom { margin: .2rem 0 .5rem; font-size: 1.5rem; font-weight: 700; line-height: 1.2; color: var(--wl-texte); overflow-wrap: anywhere; }
    .fp-etat { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin: 0; }
    .fp-unites { font-size: .875rem; color: var(--wl-texte-doux); }
    .fp-prix { display: grid; justify-items: end; align-content: start; text-align: right; }
    .fp-prix strong { font-size: 1.6rem; color: var(--wl-bleu); }
    .fp-ancien { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; font-size: .875rem; color: var(--wl-discret); }
    .fp-lettres { margin: 0; font-size: .75rem; line-height: 1.4; color: var(--wl-discret); }
    .fp-svg { width: 1rem; height: 1rem; }
    .fp-sous-titre { margin: .5rem 0 0; font-size: 1.0625rem; font-weight: 700; color: var(--wl-texte); }
    .fp-texte { margin: 0; font-size: .9375rem; line-height: 1.65; color: var(--wl-texte-doux); white-space: pre-line; }
    .fp-caracs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin: 0; padding: 0; list-style: none; }
    .fp-caracs li, .fp-rappels li { display: flex; gap: .65rem; align-items: center; min-width: 0; }
    .fp-caracs li > span:last-child { display: grid; min-width: 0; overflow-wrap: anywhere; }
    .fp-lib { font-size: .75rem; color: var(--wl-discret); }
    .fp-caracs strong { font-size: .875rem; color: var(--wl-texte); }
    .fp-pastille { display: grid; flex: none; place-items: center; width: 2.5rem; height: 2.5rem; color: var(--wl-bleu); background: var(--wl-fond-2); border-radius: .65rem; }
    .fp-pastille svg { width: 1.2rem; height: 1.2rem; }
    .fp-variantes { display: flex; flex-wrap: wrap; gap: .45rem; margin: 0; padding: 0; list-style: none; }
    .fp-variantes li { display: inline-flex; align-items: center; gap: .4rem; padding: .3rem .7rem; font-size: .8125rem; font-weight: 600; color: var(--wl-texte); background: var(--wl-fond); border-radius: 999px; }
    .fp-desactivee, .fp-variantes li.fp-desactivee { color: var(--wl-discret); text-decoration: line-through; }
    .fp-rond { width: 1.1rem; height: 1.1rem; background-position: center; background-size: cover; border: 1px solid var(--wl-bordure); border-radius: 999px; }
    .fp-imprime { background-image: repeating-conic-gradient(#F57C00 0 25%, #1E5BD8 0 50%, #FBC02D 0 75%, #388E3C 0 100%); background-size: .55rem .55rem; }
    .fp-nb { font-weight: 400; color: var(--wl-discret); }
    .fp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .fp-table { width: 100%; border-collapse: collapse; font-size: .8125rem; }
    .fp-table th, .fp-table td { padding: .45rem .4rem; text-align: left; border-bottom: 1px solid var(--wl-bordure); }
    .fp-table thead th { font-size: .7rem; font-weight: 700; text-transform: uppercase; color: var(--wl-discret); }
    .fp-table tbody th { font-weight: 600; }

    .fp-periode { padding: .3rem .75rem; font-size: .75rem; font-weight: 600; color: var(--wl-texte-doux); border: 1px solid var(--wl-bordure); border-radius: 999px; }
    .fp-mesures { display: inline-flex; margin-top: .75rem; padding: .2rem; background: var(--wl-fond); border-radius: 999px; }
    .fp-mesures button { padding: .35rem .85rem; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-texte-doux); background: none; border: 0; border-radius: 999px; cursor: pointer; }
    .fp-mesures button[aria-pressed='true'] { color: #fff; background: var(--wl-bleu); }
    .fp-total { margin: .75rem 0 0; font-size: 1.75rem; font-weight: 700; color: var(--wl-texte); }
    .fp-courbe { position: relative; height: 9rem; margin: 1rem .6rem 0; }
    .fp-courbe svg { width: 100%; height: 100%; overflow: visible; }
    .fp-point { position: absolute; width: .9rem; height: .9rem; padding: 0; background: #fff; border: 3px solid var(--wl-bleu); border-radius: 999px; transform: translate(-50%, -50%); cursor: pointer; transition: transform .2s; }
    .fp-point:hover, .fp-actif { transform: translate(-50%, -50%) scale(1.35); }
    .fp-bulle { position: absolute; z-index: 1; padding: .35rem .6rem; font-size: .75rem; font-weight: 600; white-space: nowrap; color: #fff; background: var(--wl-nuit); border-radius: .4rem; transform: translate(-50%, calc(-100% - .7rem)); pointer-events: none; }
    .fp-bulle-g { transform: translate(-100%, calc(-100% - .7rem)); }
    .fp-bulle-d { transform: translate(0, calc(-100% - .7rem)); }
    .fp-mois { display: flex; justify-content: space-between; margin: .5rem 0 0; padding: 0; list-style: none; font-size: .75rem; color: var(--wl-discret); }

    .fp-forts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem 1rem; margin: .75rem 0 0; padding: 0; list-style: none; }
    .fp-forts li { display: flex; gap: .5rem; font-size: .875rem; line-height: 1.45; color: var(--wl-texte-doux); overflow-wrap: anywhere; }
    .fp-forts svg { flex: none; width: 1.1rem; height: 1.1rem; margin-top: .1rem; color: var(--wl-ok); }

    .fp-rappels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem; margin: .75rem 0 0; padding: 0; list-style: none; }
    .fp-rappels li { position: relative; flex-direction: column; align-items: flex-start; padding: .8rem; background: var(--wl-fond); border-radius: .9rem; }
    .fp-rappel-texte { font-size: .8125rem; font-weight: 600; line-height: 1.4; color: var(--wl-texte); overflow-wrap: anywhere; }
    .fp-quand { font-size: .75rem; color: var(--wl-discret); }
    .fp-suppr { position: absolute; right: .35rem; top: .35rem; }
    .fp-note { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: .75rem; margin-top: 1rem; }
    .fp-note .wl-champ:first-child { grid-column: 1 / -1; }

    .fp-deux { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .fp-groupe { display: grid; gap: .6rem; min-width: 0; margin: .5rem 0 0; padding: 0; border: 0; }
    .fp-paire { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto; gap: .5rem; align-items: center; }
    .fp-paire-1 { grid-template-columns: minmax(0, 1fr) auto; }
    .fp-compteur { justify-self: end; }
    .fp-pied { justify-content: flex-end; padding-top: .9rem; border-top: 1px solid var(--wl-bordure); }
    .fp-lien { justify-self: start; padding: 0; font: inherit; font-size: .8125rem; font-weight: 600; color: var(--wl-bleu); background: none; border: 0; border-radius: .25rem; cursor: pointer; }
    .fp-lien:hover { text-decoration: underline; }
    .fp-icone-btn { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; color: var(--wl-texte-doux); background: transparent; border: 1px solid var(--wl-bordure); border-radius: .5rem; cursor: pointer; transition: color .2s, border-color .2s, background .2s; }
    .fp-icone-btn:hover { color: var(--wl-bleu); border-color: var(--wl-bleu-vif); }
    .fp-icone-btn svg { width: 1.05rem; height: 1.05rem; }
    .fp-corbeille { width: 2.6rem; height: 2.6rem; color: var(--wl-danger); border-color: var(--wl-danger); }
    .fp-corbeille:hover { color: var(--wl-danger); background: var(--wl-danger-fond); border-color: var(--wl-danger); }
    .fp-suppr { width: 1.8rem; height: 1.8rem; border: 0; }
    .fp-icone-btn:disabled { opacity: .45; cursor: default; }
    .fp-retour:focus-visible, .fp-vignettes button:focus-visible, .fp-mesures button:focus-visible, .fp-point:focus-visible, .fp-lien:focus-visible, .fp-icone-btn:focus-visible, .fp-ariane a:focus-visible { outline: 0; box-shadow: var(--wl-focus); }

    @media (max-width: 62rem) { .fp-grille { grid-template-columns: minmax(0, 1fr); } }
    @media (max-width: 40rem) {
      .fp-caracs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .fp-deux, .fp-forts { grid-template-columns: minmax(0, 1fr); }
      .fp-prix { justify-items: start; text-align: left; }
      .fp-paire { grid-template-columns: minmax(0, 1fr) auto; }
      .fp-paire input:nth-child(2) { grid-row: 2; }
    }
    @media (max-width: 26rem) { .fp-rappels { grid-template-columns: minmax(0, 1fr); } }
    @media (prefers-reduced-motion: reduce) { .fp-retour, .fp-point, .fp-icone-btn { transition: none; } }
  `,
})
export class FicheProduitPage implements OnInit, OnDestroy {
  protected readonly store = inject(CatalogueStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(MessageService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly id = this.route.snapshot.paramMap.get('produitId') ?? '';

  protected readonly caracMax = CARACTERISTIQUES_MAX;
  protected readonly fortsMax = POINTS_FORTS_MAX;
  protected readonly noteMax = NOTE_MAX;
  protected readonly typesRemise = [
    { label: 'Sans remise', value: 'aucune' },
    { label: 'En pourcentage (%)', value: 'pourcentage' },
    { label: 'En montant (GNF)', value: 'montant' },
  ];

  /** Photo affichée en grand. */
  protected readonly vue = signal(0);
  protected readonly mesure = signal<'montant' | 'unites'>('montant');
  protected readonly survol = signal<number | null>(null);
  protected readonly toutVoir = signal(false);
  protected readonly noteTexte = signal('');
  protected readonly noteQuand = signal('');

  /** Mode « Modifier » : la saisie, remplie depuis la fiche à l'ouverture. */
  protected readonly edition = signal(false);
  protected readonly nom = signal('');
  protected readonly prix = signal<string | number>('');
  protected readonly stock = signal<string | number>('');
  protected readonly remiseType = signal<SaisieFiche['remiseType']>('aucune');
  protected readonly remiseValeur = signal<string | number>('');
  protected readonly description = signal('');
  protected readonly categorieId = signal<string | null>(null);
  protected readonly caracteristiques = signal<Caracteristique[]>([]);
  protected readonly pointsForts = signal<string[]>([]);
  protected readonly photos = signal<PhotoPanneau[]>([]);
  protected readonly variantes = signal(variantesAEditer(null));
  private etatInitial = '';
  private photosInitiales = '';
  private variantesInitiales = '';

  /** Combinaisons enregistrées, nommées « M · Rouge ». */
  protected readonly lignesVariantes = computed(() => {
    const f = this.store.fiche();
    const nom = (liste: { id: string; nom: string }[] | undefined, id: string | null) => (id ? (liste?.find((x) => x.id === id) ?? null) : null);
    return (f?.variantes ?? []).map((v) => ({ ...v, libelle: libelleVariante(nom(f?.tailles, v.tailleId), nom(f?.couleurs, v.couleurId)) }));
  });

  protected readonly nomCategorie = computed(() => {
    const id = this.store.fiche()?.categorieId;
    return id ? (this.store.categories().find((c) => c.id === id)?.nom ?? null) : null;
  });

  protected readonly prixSaisi = computed(() => {
    const n = Number(this.prix());
    return String(this.prix()).trim() !== '' && Number.isInteger(n) && n >= 1 && n <= 1_000_000_000 ? n : null;
  });

  /** Courbe dans un repère 0–100 (étiré à la carte) ; points placés en % par-dessus, hors du SVG, pour rester ronds. */
  protected readonly courbe = computed(() => {
    const mois = this.store.fiche()?.statistiques.mois ?? [];
    const enMontant = this.mesure() === 'montant';
    const valeurs = mois.map((m) => (enMontant ? m.montant : m.unites));
    const max = Math.max(0, ...valeurs);
    const pas = mois.length > 1 ? 100 / (mois.length - 1) : 0;
    const points = mois.map((m, i) => {
      const v = valeurs[i];
      const date = new Date(`${m.mois}-01T00:00:00Z`);
      const valeur = enMontant ? `${gnf(v)} GNF` : `${gnf(v)} ${v > 1 ? 'unités' : 'unité'}`;
      return {
        mois: m.mois,
        x: i * pas,
        y: max ? 100 - (v / max) * 85 : 100,
        court: fmtMoisCourt.format(date),
        bulle: `${fmtMoisLong.format(date)} : ${valeur}`,
        aria: `${fmtMoisLong.format(date)} : ${valeur}`,
      };
    });
    const ligne = points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
    return { points, ligne, aire: points.length ? `${ligne} L 100 100 L 0 100 Z` : '' };
  });

  /** Commandes payées et notes, de la plus lointaine à venir à la plus ancienne. */
  protected readonly rappels = computed<Rappel[]>(() => {
    const f = this.store.fiche();
    if (!f) return [];
    const commandes: Rappel[] = f.dernieresCommandes.map((c) => ({
      cle: `c-${c.reference}`,
      type: 'commande',
      texte: `${c.nomClient} a payé ${c.quantite > 1 ? `${c.quantite} unités` : '1 unité'} (${gnf(c.montant)} GNF)`,
      date: new Date(c.payeeLe),
      noteId: null,
    }));
    const notes: Rappel[] = f.notes.map((n) => ({ cle: `n-${n.id}`, type: 'note', texte: n.texte, date: new Date(n.echeance), noteId: n.id }));
    return [...commandes, ...notes].sort((a, b) => b.date.getTime() - a.date.getTime());
  });

  protected readonly rappelsVus = computed(() => (this.toutVoir() ? this.rappels() : this.rappels().slice(0, 4)));

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.charger();
  }

  ngOnDestroy(): void {
    libererApercus(this.photos());
    libererVariantes(this.variantes());
  }

  protected charger(): Promise<void> {
    this.vue.set(0);
    return this.store.chargerFiche(this.id);
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }

  protected jour(d: Date): string {
    return fmtJour.format(d);
  }

  protected heure(d: Date): string {
    return fmtHeure.format(d);
  }

  protected libelleRemise(r: Remise): string {
    return r.type === 'pourcentage' ? `-${r.valeur} %` : `-${gnf(r.valeur)} GNF`;
  }

  /** Photo que le stockage ne rend pas : on la cache plutôt que d'afficher une image cassée. */
  protected masquer(e: Event): void {
    (e.target as HTMLImageElement).hidden = true;
  }

  protected modifier(): void {
    const f = this.store.fiche();
    if (!f) return;
    libererApercus(this.photos());
    libererVariantes(this.variantes());
    this.variantes.set(variantesAEditer(f));
    this.variantesInitiales = empreinteVariantes(this.variantes());
    this.nom.set(f.nom);
    this.prix.set(f.prix);
    this.stock.set(f.stock ?? '');
    this.remiseType.set(f.remise?.type ?? 'aucune');
    this.remiseValeur.set(f.remise?.valeur ?? '');
    this.description.set(f.description ?? '');
    this.categorieId.set(f.categorieId);
    this.caracteristiques.set(f.caracteristiques.map((k) => ({ ...k })));
    this.pointsForts.set([...f.pointsForts]);
    this.photos.set(photosAEditer(f.photos));
    this.photosInitiales = this.empreintePhotos();
    this.etatInitial = this.etat();
    this.edition.set(true);
  }

  protected changerCarac(i: number, champ: keyof Caracteristique, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.caracteristiques.update((l) => l.map((k, j) => (j === i ? { ...k, [champ]: v } : k)));
  }

  protected retirerCarac(i: number): void {
    this.caracteristiques.update((l) => l.filter((_, j) => j !== i));
  }

  protected changerPointFort(i: number, e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.pointsForts.update((l) => l.map((p, j) => (j === i ? v : p)));
  }

  protected retirerPointFort(i: number): void {
    this.pointsForts.update((l) => l.filter((_, j) => j !== i));
  }

  protected async enregistrer(e: Event): Promise<void> {
    e.preventDefault();
    if (this.store.occupe()) return;
    const champs = champsFiche({
      nom: this.nom(),
      prix: this.prix(),
      stock: this.stock(),
      remiseType: this.remiseType(),
      remiseValeur: this.remiseValeur(),
      description: this.description(),
      categorieId: this.categorieId(),
      caracteristiques: this.caracteristiques(),
      pointsForts: this.pointsForts(),
    });
    if (typeof champs === 'string') return annoncer(this.toast, 'error', champs);
    // Photos et variantes envoyées seulement si elles ont changé : rien n'est redéposé pour rien.
    const photos = this.empreintePhotos() === this.photosInitiales ? undefined : photosAEnregistrer(this.photos());
    const variantes = empreinteVariantes(this.variantes()) === this.variantesInitiales ? undefined : champsVariantes(variantesAEnregistrer(this.variantes()));
    if (typeof variantes === 'string') return annoncer(this.toast, 'error', variantes);
    // Stock compté par variante : celui du produit n'est plus saisi, on n'y touche pas.
    if (this.variantes().stockParVariante) delete champs.stock;
    if (await this.store.enregistrerFiche(champs, photos, variantes)) {
      annoncer(this.toast, 'success', `« ${champs.nom} » est enregistré.`);
      this.fermerEdition();
    }
  }

  protected annuler(): void {
    this.siModifie('Abandonner les modifications ?', () => this.fermerEdition());
  }

  protected retour(): void {
    this.siModifie('Quitter sans enregistrer ?', () => void this.router.navigateByUrl('/espace/catalogue'));
  }

  protected retirer(): void {
    const f = this.store.fiche();
    if (!f) return;
    this.confirmation.confirm({
      header: `Retirer « ${f.nom} » du catalogue ?`,
      message: 'Vos clients ne le verront plus. Ses ventes restent ; vous pourrez le remettre à tout moment.',
      acceptLabel: 'Retirer',
      rejectLabel: 'Garder',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: async () => {
        if (await this.store.enregistrerFiche({ active: false })) annoncer(this.toast, 'success', `« ${f.nom} » retiré du catalogue.`);
      },
    });
  }

  protected async remettre(): Promise<void> {
    const f = this.store.fiche();
    if (f && (await this.store.enregistrerFiche({ active: true }))) annoncer(this.toast, 'success', `« ${f.nom} » remis au catalogue.`);
  }

  protected async ajouterNote(e: Event): Promise<void> {
    e.preventDefault();
    if (this.store.occupe()) return;
    if (!this.noteTexte().trim()) return annoncer(this.toast, 'error', 'Écrivez le rappel.');
    if (!this.noteQuand()) return annoncer(this.toast, 'error', 'Choisissez la date et l’heure du rappel.');
    if (await this.store.ajouterNote(this.noteTexte(), new Date(this.noteQuand()))) {
      annoncer(this.toast, 'success', 'Rappel ajouté.');
      this.noteTexte.set('');
      this.noteQuand.set('');
    }
  }

  protected supprimerNote(id: string): void {
    this.confirmation.confirm({
      header: 'Supprimer ce rappel ?',
      message: 'Il disparaît de la fiche.',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Garder',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: async () => {
        if (await this.store.supprimerNote(id)) annoncer(this.toast, 'success', 'Rappel supprimé.');
      },
    });
  }

  /** Demande confirmation seulement s'il y a une saisie à perdre. */
  private siModifie(titre: string, suite: () => void): void {
    if (!this.edition() || this.etat() === this.etatInitial) return suite();
    this.confirmation.confirm({
      header: titre,
      message: 'Ce que vous avez modifié sur ce produit sera perdu.',
      acceptLabel: 'Abandonner',
      rejectLabel: 'Continuer',
      acceptButtonProps: { severity: 'danger' },
      rejectButtonProps: { severity: 'secondary', outlined: true },
      accept: suite,
    });
  }

  private fermerEdition(): void {
    libererApercus(this.photos());
    this.photos.set([]);
    libererVariantes(this.variantes());
    this.variantes.set(variantesAEditer(null));
    this.edition.set(false);
    this.vue.set(0);
  }

  private empreintePhotos(): string {
    return this.photos().map((p) => p.id).join(',');
  }

  /** Empreinte de la saisie, pour ne demander confirmation que s'il y a quelque chose à perdre. */
  private etat(): string {
    return JSON.stringify([
      this.nom(), String(this.prix()), String(this.stock()), this.remiseType(), String(this.remiseValeur()), this.description(),
      this.categorieId(), this.caracteristiques(), this.pointsForts(), this.empreintePhotos(), empreinteVariantes(this.variantes()),
    ]);
  }
}
