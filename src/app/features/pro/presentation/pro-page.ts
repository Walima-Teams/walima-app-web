import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { API } from '../../../core/auth/auth.service';
import { ProStore } from '../application/pro.store';

/** Pro du marchand : abonnement et arrêt (PIN à chaque fois, même connecté), promotions, attestation. */
@Component({
  selector: 'app-pro-page',
  imports: [DatePipe, DecimalPipe, ButtonModule, InputTextModule, MessageModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">WalimaPay Pro</h1>
        <p class="wl-page-sous">Promotions à vos clients et attestation de chiffre d'affaires.</p>
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }
      @if (store.info(); as i) {
        <p-message severity="success" [text]="i" role="status" />
      }
      @if (store.etat(); as s) {
        <section class="wl-carte wl-carte-bleue wl-anim-z">
          <div class="wl-ligne">
            <h2 class="wl-carte-titre" style="margin: 0; color: #fff">{{ s.actif ? 'Tu es Pro' : 'Pro n’est pas activé' }}</h2>
            <p-tag [value]="s.actif ? (s.arretDemande ? 'Arrêt demandé' : 'Actif') : 'Inactif'" [severity]="s.actif ? 'success' : 'secondary'" />
          </div>
          @if (!s.actif) {
            <p class="wl-doux">Pro coûte {{ s.prix | number: '1.0-0' }} GNF par mois, pris sur ton solde.</p>
          } @else if (s.arretDemande) {
            <p class="wl-doux">Pro s'arrête le {{ s.expireLe | date: 'dd/MM/yyyy' }}. Plus rien ne sera pris.</p>
          } @else {
            <p class="wl-doux">Prochain prélèvement le {{ s.prochainPrelevement | date: 'dd/MM/yyyy' }} : {{ s.prix | number: '1.0-0' }} GNF.</p>
          }
        </section>

        <section class="wl-carte">
          <h2 class="wl-carte-titre">{{ s.actif ? (s.arretDemande ? 'Continuer Pro' : 'Arrêter Pro') : 'M’abonner à Pro' }}</h2>
          <form class="wl-formulaire" (submit)="agir($event, pin, s.actif && !s.arretDemande)">
            <label class="wl-champ">
              <span class="wl-label">Ton code PIN (demandé à chaque fois)</span>
              <input pInputText #pin type="password" inputmode="numeric" autocomplete="off" maxlength="4" required />
            </label>
            <div class="wl-actions">
              @if (s.actif && !s.arretDemande) {
                <button pButton type="submit" severity="danger" [outlined]="true" label="Arrêter Pro" [disabled]="store.occupe()"></button>
              } @else {
                <button pButton type="submit" [disabled]="store.occupe()"
                        [label]="s.actif ? 'Continuer Pro' : 'Payer ' + (s.prix | number: '1.0-0') + ' GNF et m’abonner'"></button>
              }
            </div>
          </form>
        </section>

        @if (s.actif) {
          <section class="wl-carte">
            <h2 class="wl-carte-titre">Promotion</h2>
            @if (store.promotions(); as p) {
              @if (p.prochaineLe && p.derniere) {
                <p class="wl-doux" role="status">
                  Dernière promotion envoyée à {{ p.derniere.destinataires }} client{{ p.derniere.destinataires > 1 ? 's' : '' }}.
                  La prochaine pourra partir le {{ p.prochaineLe | date: 'dd/MM/yyyy' }}.
                </p>
              } @else if (p.clients === 0) {
                <p class="wl-vide">Personne n'a payé chez toi ces 90 derniers jours : pas encore de client à prévenir.</p>
              } @else {
                <form class="wl-formulaire" (submit)="envoyer($event, texte)">
                  <label class="wl-champ">
                    <span class="wl-label">Message à {{ p.clients }} client{{ p.clients > 1 ? 's' : '' }} (90 derniers jours, une promotion par semaine)</span>
                    <input pInputText #texte maxlength="300" placeholder="Ex. : Riz parfumé à -10 % ce samedi." required />
                  </label>
                  <div class="wl-actions">
                    <button pButton type="submit" label="Envoyer la promotion" [disabled]="store.occupe()"></button>
                  </div>
                </form>
              }
            }
          </section>

          <section class="wl-carte">
            <h2 class="wl-carte-titre">Attestation de chiffre d'affaires</h2>
            <form class="wl-formulaire" (submit)="attester($event, mois)">
              <label class="wl-champ">
                <span class="wl-label">Période, en mois (1 à 12)</span>
                <input pInputText #mois type="number" min="1" max="12" step="1" value="3" required />
              </label>
              <div class="wl-actions">
                <button pButton type="submit" label="Générer l'attestation" [disabled]="store.occupe()"></button>
              </div>
            </form>
            @if (store.attestation(); as a) {
              <p class="wl-chiffre">{{ a.total | number: '1.0-0' }} GNF reçus en {{ a.nombre }} paiement{{ a.nombre > 1 ? 's' : '' }}</p>
              <p class="wl-doux">Du {{ a.du | date: 'dd/MM/yyyy' }} au {{ a.au | date: 'dd/MM/yyyy' }} — référence {{ a.reference }}.</p>
              <a pButton [outlined]="true" size="small" label="Ouvrir la page à imprimer ou à envoyer"
                 [href]="lien(a.reference)" target="_blank" rel="noopener"></a>
            }
          </section>
        }
      }
    </div>
  `,
})
export class ProPage implements OnInit {
  protected readonly store = inject(ProStore);

  ngOnInit(): void {
    void this.store.charger();
  }

  /** Page publique que la banque ou le fournisseur ouvre avec la référence. */
  protected lien(reference: string): string {
    return `${API}/attestations/${encodeURIComponent(reference)}`;
  }

  /** Le PIN est effacé du champ après chaque essai, réussi ou non. */
  protected async agir(e: Event, pin: HTMLInputElement, arret: boolean): Promise<void> {
    e.preventDefault();
    const valeur = pin.value;
    pin.value = '';
    if (arret) {
      if (!confirm('Arrêter Pro ? Tu restes Pro jusqu’à la fin du mois payé, puis plus rien ne sera pris.')) return;
      await this.store.arreter(valeur);
    } else {
      await this.store.souscrire(valeur);
    }
  }

  protected async envoyer(e: Event, texte: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (!confirm(`Envoyer « ${texte.value.trim()} » ? Tu ne pourras plus en envoyer pendant 7 jours.`)) return;
    if (await this.store.envoyerPromotion(texte.value)) texte.value = '';
  }

  protected async attester(e: Event, mois: HTMLInputElement): Promise<void> {
    e.preventDefault();
    await this.store.demanderAttestation(Number(mois.value));
  }
}
