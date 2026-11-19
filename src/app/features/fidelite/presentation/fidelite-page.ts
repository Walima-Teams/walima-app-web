import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { FideliteStore, TAMPONS_MAX, TAMPONS_MIN } from '../application/fidelite.store';
import { annoncer, toasterRetours } from '../../../shared/retours';

/** Carte de fidélité du marchand : réglage, arrêt, cartes pleines et remise de l'article (comme l'app). */
@Component({
  selector: 'app-fidelite-page',
  imports: [DatePipe, ButtonModule, InputTextModule, TagModule],
  template: `
    <div class="wl-page">
      <header>
        <h1 class="wl-page-titre">Carte de fidélité</h1>
        <p class="wl-page-sous">Récompensez vos clients fidèles avec un article offert.</p>
      </header>
      @if (store.etat(); as s) {
        @if (s.carte; as c) {
          <section class="wl-carte wl-carte-bleue wl-anim-z">
            <div class="wl-ligne">
              <h2 class="wl-carte-titre" style="margin: 0; color: #fff">{{ c.active ? 'Ma carte est active' : 'Ma carte est arrêtée' }}</h2>
              <p-tag [value]="c.active ? 'Active' : 'Arrêtée'" [severity]="c.active ? 'success' : 'secondary'" />
            </div>
            <p class="wl-chiffre">{{ c.tampons }} achats = {{ c.cadeau }} offert</p>
            @if (c.minimum > 0) { <p class="wl-doux">Un tampon par achat d'au moins {{ c.minimum }} GNF.</p> }
            <p class="wl-doux">{{ s.clients }} client{{ s.clients > 1 ? 's' : '' }} avec des tampons.</p>
            @if (!c.active && c.gardeeJusquAu) {
              <p class="wl-doux" role="status">Leurs tampons sont gardés jusqu'au {{ c.gardeeJusquAu | date: 'dd/MM/yyyy' }}.</p>
            }
          </section>
        }

        <section class="wl-carte">
          <h2 class="wl-carte-titre">Cartes pleines : article à remettre</h2>
          @if (store.pleines().length === 0) {
            <p class="wl-vide">Aucune carte pleine pour le moment.</p>
          } @else {
            <ul class="wl-liste">
              @for (p of store.pleines(); track p.clientId) {
                <li>
                  <span><strong>{{ p.nom }}</strong>@if (p.telephone) { <span class="wl-doux"> ({{ p.telephone }})</span> }</span>
                  <button pButton type="button" size="small" label="Remis" [disabled]="store.occupe()" (click)="remettre(p.clientId, p.nom)"></button>
                </li>
              }
            </ul>
          }
        </section>

        <section class="wl-carte">
          <h2 class="wl-carte-titre">{{ s.carte === null ? 'Créer ma carte' : s.carte.active ? 'Modifier ma carte' : 'Relancer ma carte' }}</h2>
          <form class="wl-formulaire" (submit)="enregistrer($event, tampons, cadeau, minimum)">
            <div class="wl-deux">
              <label class="wl-champ">
                <span class="wl-label">Nombre d'achats pour remplir la carte</span>
                <input pInputText #tampons type="number" [min]="min" [max]="max" step="1" [value]="s.carte?.tampons ?? 10" required />
              </label>
              <label class="wl-champ">
                <span class="wl-label">Article offert</span>
                <input pInputText #cadeau maxlength="80" [value]="s.carte?.cadeau ?? ''" placeholder="Ex. : un pain, une coupe" required />
              </label>
              <label class="wl-champ">
                <span class="wl-label">Achat minimum pour un tampon, en GNF (facultatif)</span>
                <input pInputText #minimum type="number" min="0" max="100000000" step="1" [value]="s.carte?.minimum ?? 0" />
              </label>
            </div>
            <div class="wl-actions">
              <button pButton type="submit" [disabled]="store.occupe()"
                      [label]="s.carte === null ? 'Créer la carte' : s.carte.active ? 'Enregistrer' : 'Relancer la carte'"></button>
              @if (s.carte?.active) {
                <button pButton type="button" severity="danger" [outlined]="true" label="Arrêter la carte" [disabled]="store.occupe()" (click)="arreter()"></button>
              }            </div>
          </form>
        </section>
      }
    </div>
  `,
})export class FidelitePage implements OnInit {
  protected readonly store = inject(FideliteStore);
  protected readonly min = TAMPONS_MIN;
  protected readonly max = TAMPONS_MAX;
  private readonly toast = inject(MessageService);

  constructor() {
    toasterRetours(this.store.erreur);
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected async enregistrer(
    e: Event,
    tampons: HTMLInputElement,
    cadeau: HTMLInputElement,
    minimum: HTMLInputElement,
  ): Promise<void> {
    e.preventDefault();
    const ok = await this.store.enregistrer({
      tampons: Number(tampons.value),
      cadeau: cadeau.value,
      minimum: minimum.value === '' ? 0 : Number(minimum.value),
    });
    if (ok) annoncer(this.toast, 'success', 'Enregistré.');
  }

  protected async arreter(): Promise<void> {
    if (
      confirm(
        'Arrêter la carte ? Tes clients ne gagnent plus de tampons. Ceux déjà gagnés sont gardés 90 jours : tu peux relancer la carte d’ici là.',
      ) &&
      (await this.store.arreter())
    ) {
      annoncer(this.toast, 'success', 'Carte arrêtée. Les tampons gagnés sont gardés 90 jours.');
    }
  }

  protected async remettre(clientId: string, nom: string): Promise<void> {
    if (confirm(`Confirme seulement quand tu as remis l'article à ${nom}. Sa carte repart de zéro.`) && (await this.store.remettre(clientId))) {
      annoncer(this.toast, 'success', `Article remis à ${nom} : sa carte repart de zéro.`);
    }
  }
}
