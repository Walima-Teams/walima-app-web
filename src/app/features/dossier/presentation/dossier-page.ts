import { DatePipe, DecimalPipe, formatDate } from '@angular/common';
import { Component, LOCALE_ID, OnInit, computed, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { DossierStore } from '../application/dossier.store';
import { EtatElement } from '../data-access/dossier.api';
import { Etat, annoncer, annoncerEtat, toasterRetours } from '../../../shared/retours';

const ETATS: Record<EtatElement, { texte: string; severite: 'success' | 'info' | 'warn' | 'danger' | 'secondary' }> = {
  valide: { texte: 'Validé', severite: 'success' },
  en_attente: { texte: 'En attente', severite: 'info' },
  a_corriger: { texte: 'À corriger', severite: 'warn' },
  refuse: { texte: 'Refusé', severite: 'danger' },
  a_fournir: { texte: 'À fournir', severite: 'secondary' },
  expire: { texte: 'Expiré', severite: 'danger' },
};

/** Dossier du marchand : état de chaque pièce, dépôt, demande de palier, contestation d'une suspension. */
@Component({
  selector: 'app-dossier-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, InputTextModule, TagModule, TextareaModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Mon dossier</h1>
        <p class="wl-page-sous">L'état de vos pièces, votre palier et vos demandes. La candidature se fait dans l'application.</p>
      </header>
      @if (store.dossier(); as d) {
        @if (d.commerce; as c) {
          @if (c.status === 'suspended') {
            <section class="wl-carte">
              <h2 class="wl-carte-titre">Commerce suspendu</h2>
              @if (c.motifStatut) { <p>Motif : {{ c.motifStatut }}</p> }
              <p class="wl-doux">Vous ne recevez plus de paiements. Si vous pensez qu'il y a une erreur, expliquez-le aux agents.</p>
              <textarea pTextarea #texte maxlength="500" rows="3" aria-label="Pourquoi je conteste"></textarea>
              <div class="wl-actions" style="margin-top: .75rem">
                <button pButton type="button" label="Contester la suspension" [disabled]="store.occupe()" (click)="contester(texte)"></button>
              </div>
            </section>
          }
          @for (t of expirees(); track t) {
            <p class="wl-attention" role="status">{{ t }}</p>
          }
        }

        <section class="wl-carte">
          <h2 class="wl-carte-titre">Pièces du dossier</h2>
          @for (e of d.pieces; track e.code) {
            <div class="wl-ligne">
              <span>{{ e.libelle }}@if (e.motif) { <small class="wl-doux"> — {{ e.motif }}</small> }</span>
              <p-tag [value]="etat(e.etat).texte" [severity]="etat(e.etat).severite" />
            </div>
          }
          <p class="wl-doux">L'identité, le certificat de résidence, la photo prise sur place et le reversement se complètent dans l'application.</p>
        </section>

        @if (d.commerce) {
          <section class="wl-carte">
            <h2 class="wl-carte-titre">Pièces d'entreprise</h2>
            @for (p of d.piecesEntreprise; track p.type) {
              <div class="wl-champ" style="margin-bottom: 1rem">
                <div class="wl-ligne">
                  <strong>{{ p.libelle }}</strong>
                  <p-tag [value]="statut(p.statut).texte" [severity]="statut(p.statut).severite" />
                </div>
                @if (p.motif) { <small class="wl-doux">Motif du refus : {{ p.motif }}</small> }
                @if (p.expireLe) { <small class="wl-doux">Valable jusqu'au {{ p.expireLe | date: 'dd/MM/yyyy' }}</small> }
                @if (p.statut !== 'valide' && p.statut !== 'en_attente' || p.expireLe) {
                  <div #ligne class="wl-actions" style="margin-top: .5rem; flex-wrap: wrap">
                    @if (p.type === 'rccm' || p.type === 'nif') {
                      <input pInputText name="numero" placeholder="Numéro" maxlength="60" [attr.aria-label]="'Numéro du ' + p.libelle" />
                    }
                    @if (p.type === 'rccm') {
                      <input pInputText name="delivre" type="date" aria-label="Date de délivrance du RCCM" />
                    }
                    <input name="recto" type="file" accept="image/*" class="wl-saisie" style="width: auto" aria-label="Photo recto" />
                    <input name="verso" type="file" accept="image/*" class="wl-saisie" style="width: auto" aria-label="Photo verso (facultatif)" />
                    <button pButton type="button" label="Envoyer" [disabled]="store.occupe()" (click)="envoyer(p.type, ligne)"></button>
                  </div>
                }
              </div>
            }          </section>

          <section class="wl-carte">
            <h2 class="wl-carte-titre">Palier</h2>
            <p>Palier actuel : <strong>{{ palierActuel() }}</strong>@if (d.commerce.palierDemande) { · demande en cours : {{ libellePalier(d.commerce.palierDemande) }} }</p>
            @for (p of paliersSuivants(); track p.code) {
              <div class="wl-champ" style="margin-bottom: .75rem">
                <strong>{{ p.libelle }}</strong> <span class="wl-doux">{{ p.pour }}</span>
                <small class="wl-doux">Plafond : {{ p.plafondMensuel === null ? 'sur décision d’un agent' : (p.plafondMensuel | number: '1.0-0') + ' GNF par mois' }}</small>
                <small class="wl-doux">Pièces : {{ p.pieces.join(' · ') }}</small>
                <div class="wl-actions" style="margin-top: .5rem">
                  <button pButton type="button" [label]="'Demander ' + p.libelle" [disabled]="store.occupe() || d.commerce.palierDemande === p.code"
                          (click)="store.demanderPalier(p.code)"></button>
                </div>
              </div>
            } @empty {
              <p class="wl-doux">Vous êtes au palier le plus haut ouvert.</p>
            }
          </section>
        }
      }
    </div>
  `,
})
export class DossierPage implements OnInit {
  protected readonly store = inject(DossierStore);
  private readonly toast = inject(MessageService);
  private readonly locale = inject(LOCALE_ID);

  /** Pièces expirées : un encart chacune, et un toast à l'arrivée sur la page. */
  protected readonly expirees = computed(() =>
    (this.store.dossier()?.commerce?.piecesExpirees ?? []).map(
      (p) => `${p.libelle} expirée le ${formatDate(p.expireLe, 'dd/MM/yyyy', this.locale)} : renvoyez-la.`,
    ),
  );
  private readonly etatExpirees = computed<Etat | null>(() =>
    this.expirees().length ? { gravite: 'warn', texte: this.expirees().join(' ') } : null,
  );

  constructor() {
    toasterRetours(this.store.erreur, this.store.info);
    annoncerEtat(this.etatExpirees);
  }

  /** Rang d'un palier = sa place dans la liste du serveur (du plus bas au plus haut). */
  private readonly rang = (code: string) => this.store.dossier()?.paliers.findIndex((p) => p.code === code) ?? -1;

  protected readonly paliersSuivants = computed(() => {
    const d = this.store.dossier();
    if (!d?.commerce || d.commerce.status !== 'active') return [];
    return d.paliers.filter((p) => p.ouvert && this.rang(p.code) > this.rang(d.commerce!.palier));
  });

  protected readonly palierActuel = computed(() => this.libellePalier(this.store.dossier()?.commerce?.palier ?? ''));

  ngOnInit(): void {
    void this.store.charger();
  }

  protected etat = (e: EtatElement) => ETATS[e];

  protected statut(s: string) {
    return ETATS[s === 'absent' ? 'a_fournir' : s === 'remplace' ? 'valide' : (s as EtatElement)];
  }

  protected libellePalier(code: string): string {
    return this.store.dossier()?.paliers.find((p) => p.code === code)?.libelle ?? code;
  }

  protected async contester(texte: HTMLTextAreaElement): Promise<void> {
    if (await this.store.contester(texte.value)) texte.value = '';
  }

  protected async envoyer(type: string, ligne: HTMLElement): Promise<void> {
    const champ = (nom: string) => ligne.querySelector<HTMLInputElement>(`input[name="${nom}"]`);
    const [recto, verso, numero, delivre] = [champ('recto')!, champ('verso')!, champ('numero'), champ('delivre')];
    const photo = recto.files?.[0];
    if (!photo) return annoncer(this.toast, 'error', 'Choisissez au moins la photo recto.');
    const ok = await this.store.envoyerPiece(
      { type, numero: numero?.value.trim() || undefined, delivreLe: delivre?.value || undefined },
      photo,
      verso.files?.[0],
    );
    if (ok) {
      recto.value = '';
      verso.value = '';
    }
  }
}
