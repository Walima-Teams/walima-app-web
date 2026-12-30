import { DatePipe, DecimalPipe, formatDate } from '@angular/common';
import { ChangeDetectionStrategy, Component, LOCALE_ID, computed, effect, inject, input } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { Etat, annoncerEtat, toasterRetours } from '../../../shared/retours';
import { AssociationStore } from '../application/association.store';
import { DossierAssociation, PieceAssociation, ROLES_DU_BUREAU } from '../data-access/association.api';

type Severite = 'success' | 'info' | 'warn' | 'danger' | 'secondary';

const STATUTS: Record<PieceAssociation['statut'], { texte: string; severite: Severite }> = {
  valide: { texte: 'Validé', severite: 'success' },
  en_attente: { texte: 'En attente', severite: 'info' },
  refuse: { texte: 'Refusé', severite: 'danger' },
  absent: { texte: 'À fournir', severite: 'secondary' },
  expire: { texte: 'Expiré', severite: 'danger' },
};

/** Le dossier d'une association, pour son bureau : ce qui bloque, le plafond, les pièces, les responsables. */
@Component({
  selector: 'app-dossier-association',
  imports: [DatePipe, DecimalPipe, ButtonModule, TagModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `:host { display: contents; }`,
  template: `
    @switch (store.etat()) {
      @case ('chargement') { <p class="wl-doux" role="status">Chargement du dossier…</p> }
      @case ('erreur') {
        <section class="wl-carte">
          <p>Le dossier de l'association n'a pas pu être lu.</p>
          <div class="wl-actions"><button pButton type="button" label="Réessayer" (click)="store.charger(orgId())"></button></div>
        </section>
      }
    }
    @if (store.dossier(); as d) {
      @if (alerte(); as a) {
        <p [class]="a.gravite === 'error' ? 'wl-erreur' : 'wl-attention'" role="status">{{ a.texte }}</p>
      }

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Dossier de l'association</h2>
        <div class="wl-ligne">
          <span>Niveau</span>
          <strong>{{ niveaux[d.niveau] }}</strong>
        </div>
        @if (d.sortiesOuvertes) {
          <div class="wl-ligne">
            <span>Dépenses possibles ce mois-ci</span>
            <strong>{{ d.plafond.reste | number: '1.0-0' }} GNF sur {{ d.plafond.mensuel | number: '1.0-0' }}</strong>
          </div>
        }
        @if (d.niveau === 'de_fait') {
          <p class="wl-doux">Avec le récépissé (ou l'agrément) et les statuts validés, le plafond passe à 50 000 000 GNF par mois.</p>
        } @else if (d.niveau === 'declaree') {
          <p class="wl-doux">Un agent WalimaPay peut accorder un plafond plus haut.</p>
        }
      </section>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Pièces</h2>
        @for (p of d.pieces; track p.type) {
          <div class="wl-champ" style="margin-bottom: 1rem">
            <div class="wl-ligne">
              <strong>{{ p.libelle }}</strong>
              <p-tag [value]="statut(p, d).texte" [severity]="statut(p, d).severite" />
            </div>
            @if (p.motif) { <small class="wl-doux">Motif du refus : {{ p.motif }}</small> }
            @if (p.remplacement; as r) {
              <small class="wl-doux">
                {{ r.statut === 'en_attente' ? 'Nouvel envoi en attente de vérification.' : 'Nouvel envoi refusé : ' + r.motif }}
              </small>
            }
            @if (p.expireLe) { <small class="wl-doux">Valable jusqu'au {{ p.expireLe | date: 'dd/MM/yyyy' }}</small> }
            @if (aEnvoyer(p, d)) {
              <div class="wl-actions" style="align-items: end">
                <label class="wl-champ" style="max-width: 100%">
                  <span class="wl-aide">Première page, ou PDF complet</span>
                  <input #recto type="file" accept="image/*,application/pdf" class="wl-saisie" [attr.aria-label]="p.libelle + ' : première page ou PDF complet'" />
                </label>
                <label class="wl-champ" style="max-width: 100%">
                  <span class="wl-aide">Deuxième page (facultatif)</span>
                  <input #verso type="file" accept="image/*,application/pdf" class="wl-saisie" [attr.aria-label]="p.libelle + ' : deuxième page (facultatif)'" />
                </label>
                <button pButton type="button" label="Envoyer" [attr.aria-label]="'Envoyer : ' + p.libelle"
                        [disabled]="store.occupe()" (click)="envoyer(p.type, recto, verso)"></button>
              </div>
            }
          </div>
        }
        <p class="wl-doux">
          @if (d.peutEnvoyer) {
            Photo ou PDF, 10 Mo au plus. Plusieurs pages : envoyez un seul PDF.
          } @else {
            Seuls le président et le trésorier envoient les pièces.
          }
        </p>
      </section>

      <section class="wl-carte">
        <h2 class="wl-carte-titre">Bureau</h2>
        @for (b of d.bureau; track $index) {
          <div class="wl-ligne">
            <span>{{ b.nom }} <small class="wl-doux">{{ roles[b.role] }}</small></span>
            <p-tag [value]="b.identiteVerifiee ? 'Identité vérifiée' : 'Identité à vérifier'" [severity]="b.identiteVerifiee ? 'success' : 'warn'" />
          </div>
        }
        <p class="wl-doux">Chacun fait vérifier sa pièce d'identité dans l'application mobile. Un changement de président ou de trésorier demande un nouveau PV.</p>
      </section>
    }
  `,
})
export class DossierAssociationCarte {
  readonly orgId = input.required<string>();
  protected readonly store = inject(AssociationStore);
  private readonly locale = inject(LOCALE_ID);
  protected readonly roles = ROLES_DU_BUREAU;
  protected readonly niveaux = {
    aucun: 'Dossier incomplet',
    de_fait: 'Association de fait, vérifiée',
    declaree: 'Association déclarée, vérifiée',
  };

  /** Ce qui bloque ou va bloquer les dépenses : encart dans la page, et toast à l'arrivée. */
  protected readonly alerte = computed<Etat | null>(() => {
    const d = this.store.dossier();
    if (!d || d.niveau !== 'aucun') return null;
    const manque = `Il manque : ${d.manques.join(', ')}.`;
    if (d.finDeGrace) {
      const fin = formatDate(d.finDeGrace, 'dd/MM/yyyy', this.locale);
      return { gravite: 'warn', texte: `Les dépenses s'arrêteront le ${fin} si le dossier est incomplet. ${manque}` };
    }
    const debut = d.pvARenouveler ? 'Le bureau a changé : aucune' : 'Aucune';
    return {
      gravite: 'error',
      texte: `${debut} dépense ne peut partir pour le moment. ${manque} Les cotisations continuent d'entrer.`,
    };
  });

  constructor() {
    toasterRetours(this.store.erreur, this.store.info);
    annoncerEtat(this.alerte);
    effect(() => void this.store.charger(this.orgId()));
  }

  protected statut(p: PieceAssociation, d: DossierAssociation): { texte: string; severite: Severite } {
    return this.pvPerime(p, d) ? { texte: 'À renouveler', severite: 'warn' } : STATUTS[p.statut];
  }

  protected aEnvoyer(p: PieceAssociation, d: DossierAssociation): boolean {
    if (!d.peutEnvoyer || p.statut === 'en_attente' || p.remplacement?.statut === 'en_attente') return false;
    return p.statut !== 'valide' || !!p.expireLe || this.pvPerime(p, d);
  }

  protected async envoyer(type: string, recto: HTMLInputElement, verso: HTMLInputElement): Promise<void> {
    if (await this.store.envoyer(type, recto.files?.[0], verso.files?.[0])) recto.value = verso.value = '';
  }

  /** Le PV validé est celui de l'ancien bureau. */
  private pvPerime(p: PieceAssociation, d: DossierAssociation): boolean {
    return d.pvARenouveler && p.type === 'pv_election' && p.statut === 'valide';
  }
}
