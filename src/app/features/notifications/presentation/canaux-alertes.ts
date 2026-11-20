import { Component, OnInit, inject } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { TagModule } from 'primeng/tag';
import { TypeAlerte } from '../../alertes/data-access/alertes.api';
import { NotificationsStore, TYPES } from '../application/notifications.store';
import { Canal } from '../data-access/notifications.api';

const NOMS: Record<Canal, string> = { email: 'E-mail', sms: 'SMS' };
const ALERTES: Record<TypeAlerte, string> = {
  reclamation: 'Réclamation d’un client',
  piece: 'Pièce du dossier bientôt expirée',
  pro: 'Abonnement Pro',
  plafond: 'Plafond d’encaissement',
};

/**
 * Canaux d'alerte : coordonnée confirmée par code, puis grille alerte × canal (US-31 à US-36).
 * Cartes de la page Alertes depuis 35.8 (ancienne page Notifications, son adresse y redirige).
 */
@Component({
  selector: 'app-canaux-alertes',
  imports: [ButtonModule, InputTextModule, TagModule],
  template: `
      @if (!store.charge()) {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Canaux</h2>
          <p class="wl-doux">{{ store.erreur() ? 'Les canaux n’ont pas pu être chargés.' : 'Chargement…' }}</p>
        </section>
      } @else {
        <section class="wl-carte">
          <h2 class="wl-carte-titre">Canaux</h2>
          <p class="wl-doux">Recevez vos alertes par e-mail ou par SMS, en plus de l'application.</p>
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
                @for (c of store.parCanal(); track c.canal) {
                  <th scope="col">
                    {{ nom(c.canal) }}
                    @if (!c.regle?.verifiee) { <br /><span class="wl-doux">(à confirmer)</span> }
                  </th>
                }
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
                        [disabled]="store.occupe()"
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
  `,
})
export class CanauxAlertes implements OnInit {
  protected readonly store = inject(NotificationsStore);
  protected readonly types = TYPES;
  private readonly toast = inject(MessageService);

  async ngOnInit(): Promise<void> {
    if (!(await this.store.charger())) this.echec();
  }

  /** Toast rouge avec le motif de l'échec (visible où que l'on soit dans la page). */
  private echec(): void {
    this.toast.add({ severity: 'error', summary: 'Erreur', detail: this.store.erreur() ?? 'Action impossible.', life: 6000 });
  }

  private reussite(detail: string): void {
    this.toast.add({ severity: 'success', summary: 'C’est fait', detail, life: 4000 });
  }

  /** Après une saisie : code envoyé, ou rien à faire si la coordonnée était déjà confirmée. */
  private codeDemande(canal: Canal): void {
    const regle = this.store.parCanal().find((c) => c.canal === canal)?.regle;
    if (regle?.verifiee) this.reussite(`${NOMS[canal]} déjà confirmé : ${regle.coordonnee}.`);
    else this.toast.add({ severity: 'info', summary: 'Code envoyé', detail: `Saisissez le code reçu sur ${regle?.coordonnee ?? NOMS[canal]}.`, life: 6000 });
  }

  protected nom(c: Canal): string {
    return NOMS[c];
  }

  protected alerte(t: TypeAlerte): string {
    return ALERTES[t];
  }

  protected async definir(e: Event, canal: Canal, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (!(await this.store.definir(canal, champ.value))) return this.echec();
    champ.value = '';
    this.codeDemande(canal);
  }

  protected async renvoyer(canal: Canal, coordonnee: string): Promise<void> {
    if (await this.store.definir(canal, coordonnee)) this.codeDemande(canal);
    else this.echec();
  }

  protected async verifier(e: Event, canal: Canal, champ: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (!(await this.store.verifier(canal, champ.value))) return this.echec();
    champ.value = '';
    this.reussite(`${NOMS[canal]} confirmé : vous pouvez choisir ses alertes dans la grille.`);
  }

  /** Refus : la case reprend son état (le signal n'a pas changé, Angular ne la redessinerait pas). */
  protected async basculer(canal: Canal, type: TypeAlerte, caseACocher: HTMLInputElement): Promise<void> {
    if (await this.store.basculer(canal, type)) {
      this.reussite(`${ALERTES[type]} ${caseACocher.checked ? 'sera envoyée' : 'ne sera plus envoyée'} par ${NOMS[canal]}.`);
    } else {
      caseACocher.checked = !caseACocher.checked;
      this.echec();
    }
  }

  protected async couper(canal: Canal): Promise<void> {
    if (!confirm(`Couper le canal ${NOMS[canal]} ? La coordonnée est oubliée et plus aucune alerte n'y sera envoyée.`)) return;
    if (await this.store.couper(canal)) this.reussite(`Canal ${NOMS[canal]} coupé.`);
    else this.echec();
  }
}
