import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { TagModule } from 'primeng/tag';
import { TypeAlerte } from '../../alertes/data-access/alertes.api';
import { CANAUX, NotificationsStore, TYPES } from '../application/notifications.store';
import { Canal } from '../data-access/notifications.api';

const NOMS: Record<Canal, string> = { email: 'E-mail', sms: 'SMS' };
const ALERTES: Record<TypeAlerte, string> = {
  reclamation: 'Réclamation d’un client',
  piece: 'Pièce du dossier bientôt expirée',
  pro: 'Abonnement Pro',
  plafond: 'Plafond d’encaissement',
};

/** Canaux d'alerte : coordonnée confirmée par code, puis grille alerte × canal (US-31 à US-36). */
@Component({
  selector: 'app-notifications-page',
  imports: [ButtonModule, InputTextModule, MessageModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Notifications</h1>
        <p class="wl-page-sous">Recevez vos alertes par e-mail ou par SMS, en plus de l'application.</p>
      </header>
      @if (store.erreur(); as e) {
        <p-message severity="error" [text]="e" role="alert" />
      }

      @if (!store.charge()) {
        @if (!store.erreur()) { <p class="wl-doux">Chargement…</p> }
      } @else {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Canaux</h2>
          <ul class="wl-liste">
            @for (c of store.parCanal(); track c.canal) {
              <li>
                <div>
                  <strong>{{ nom(c.canal) }}</strong>
                  @if (!c.regle) {
                    <p-tag value="Non activé" severity="secondary" />
                  } @else if (c.regle.verifiee) {
                    <p-tag value="Confirmé" severity="success" />
                    <br /><span class="wl-doux">{{ c.regle.coordonnee }}</span>
                  } @else {
                    <p-tag value="Code à saisir" severity="warn" />
                    <br /><span class="wl-doux">Code demandé pour {{ c.regle.coordonnee }}, valable 10 minutes. Rien reçu ? Renvoyez le code.</span>
                  }

                  @if (c.regle && !c.regle.verifiee) {
                    <form class="wl-formulaire" (submit)="verifier($event, c.canal, code)">
                      <label class="wl-champ">
                        <span class="wl-label">Code reçu (6 chiffres)</span>
                        <input pInputText #code inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
                      </label>
                      <div class="wl-actions">
                        <button pButton type="submit" label="Confirmer" [disabled]="store.occupe()"></button>
                        <button pButton type="button" [outlined]="true" label="Renvoyer le code" [disabled]="store.occupe()" (click)="renvoyer(c.canal, c.regle.coordonnee)"></button>
                      </div>
                    </form>
                  }

                  <form class="wl-formulaire" (submit)="definir($event, c.canal, coord)">
                    <label class="wl-champ">
                      <span class="wl-label">{{ c.regle ? 'Changer ' : '' }}{{ c.canal === 'email' ? 'Adresse e-mail' : 'Numéro (format international)' }}</span>
                      <input
                        pInputText
                        #coord
                        [type]="c.canal === 'email' ? 'email' : 'tel'"
                        [autocomplete]="c.canal === 'email' ? 'email' : 'tel'"
                        [placeholder]="c.canal === 'email' ? 'nom@exemple.com' : '+224620000000'"
                        maxlength="200"
                        required
                      />
                    </label>
                    <div class="wl-actions">
                      <button pButton type="submit" label="Recevoir un code" [disabled]="store.occupe()"></button>
                    </div>
                  </form>
                </div>
                @if (c.regle) {
                  <button pButton type="button" size="small" severity="danger" [outlined]="true" label="Couper" [disabled]="store.occupe()" (click)="couper(c.canal)"></button>
                }
              </li>
            }
          </ul>
        </section>

        <section class="wl-carte">
          <h2 class="wl-carte-titre">Quelles alertes sur quel canal</h2>
          <p class="wl-doux">Une case ne se coche qu'une fois le canal confirmé. L'application reçoit toujours toutes les alertes.</p>
          <table class="wl-tableau">
            <thead>
              <tr>
                <th scope="col">Alerte</th>
                @for (c of canaux; track c) { <th scope="col">{{ nom(c) }}</th> }
              </tr>
            </thead>
            <tbody>
              @for (t of types; track t) {
                <tr>
                  <th scope="row">{{ alerte(t) }}</th>
                  @for (c of store.parCanal(); track c.canal) {
                    <td>
                      <input
                        type="checkbox"
                        [attr.aria-label]="alerte(t) + ' par ' + nom(c.canal)"
                        [checked]="!!c.regle?.verifiee && c.regle!.alertes.includes(t)"
                        [disabled]="!c.regle?.verifiee || store.occupe()"
                        (change)="basculer(c.canal, t, $any($event.target))"
                      />
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </section>
      }
    </div>
  `,
})
export class NotificationsPage implements OnInit {
  protected readonly store = inject(NotificationsStore);
  protected readonly canaux = CANAUX;
  protected readonly types = TYPES;

  ngOnInit(): void {
    void this.store.charger();
  }

  protected nom(c: Canal): string {
    return NOMS[c];
  }

  protected alerte(t: TypeAlerte): string {
    return ALERTES[t];
  }

  protected async definir(e: Event, canal: Canal, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (await this.store.definir(canal, champ.value)) champ.value = '';
  }

  protected renvoyer(canal: Canal, coordonnee: string): void {
    void this.store.definir(canal, coordonnee);
  }

  protected async verifier(e: Event, canal: Canal, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (await this.store.verifier(canal, champ.value)) champ.value = '';
  }

  /** Refus : la case reprend son état (le signal n'a pas changé, Angular ne la redessinerait pas). */
  protected async basculer(canal: Canal, type: TypeAlerte, caseACocher: HTMLInputElement): Promise<void> {
    if (!(await this.store.basculer(canal, type))) caseACocher.checked = !caseACocher.checked;
  }

  protected couper(canal: Canal): void {
    if (confirm(`Couper le canal ${NOMS[canal]} ? La coordonnée est oubliée et plus aucune alerte n'y sera envoyée.`)) {
      void this.store.couper(canal);
    }
  }
}
