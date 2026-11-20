import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { montantEnLettres } from '../../../shared/montant-en-lettres';
import { toasterRetours } from '../../../shared/retours';
import { ZoneLivraison } from '../../catalogue/data-access/catalogue.api';
import { COMMUNES_CONAKRY, LivraisonStore, PRIX_MAX, ZONES_MAX } from '../application/livraison.store';

/** Carte « Livraison » de Mon commerce : je livre ou non, zones et prix (28.24c, déplacée de Commandes en 35.8). */
@Component({
  selector: 'app-livraison-carte',
  imports: [ButtonModule, InputTextModule],
  styles: `
    .liv-zone { display: grid; grid-template-columns: minmax(0, 1fr) 11rem auto; gap: .75rem; align-items: start; }
    .liv-zone + .liv-zone { margin-top: .75rem; }
    .liv-communes { display: flex; flex-wrap: wrap; gap: .5rem; }
    .liv-coche { display: flex; gap: .6rem; align-items: center; font-weight: 600; cursor: pointer; }
    .liv-coche input { width: 1.25rem; height: 1.25rem; accent-color: var(--wl-bleu); }
    .liv-retirer { margin-top: 1.6rem; }
    @media (max-width: 40rem) {
      .liv-zone { grid-template-columns: minmax(0, 1fr); gap: .5rem; }
      .liv-zone + .liv-zone { padding-top: .75rem; border-top: 1px solid var(--wl-bordure); }
      .liv-retirer { margin-top: 0; justify-self: start; }
    }
  `,
  template: `
    <section class="wl-carte" aria-labelledby="titre-livraison">
      <h2 class="wl-carte-titre" id="titre-livraison">Livraison</h2>
      @if (!store.livraison()) {
        <p class="wl-doux" role="status">{{ store.occupe() ? 'Chargement…' : 'La livraison n’a pas pu être lue : rechargez la page.' }}</p>
      } @else {
      <form class="wl-formulaire" (submit)="enregistrer($event)">
        <label class="liv-coche">
          <input type="checkbox" name="active" [checked]="active()" (change)="active.set($any($event.target).checked)" />
          Je livre mes clients
        </label>
        <p class="wl-aide">Sans livraison, vos clients passent chercher leur commande au commerce.</p>

        @for (z of zones(); track $index; let i = $index) {
          <div class="liv-zone">
            <label class="wl-champ">
              <span class="wl-label">Zone</span>
              <input pInputText [name]="'zone-' + i" maxlength="60" required [value]="z.nom" (input)="changer(i, { nom: $any($event.target).value })" />
            </label>
            <label class="wl-champ">
              <span class="wl-label">Prix (GNF)</span>
              <input pInputText [name]="'prix-' + i" type="number" inputmode="numeric" min="0" [max]="prixMax" step="1" required
                     [value]="z.prix" (input)="changer(i, { prix: +$any($event.target).value })" />
              <span class="wl-aide">{{ z.prix ? lettres(z.prix) : 'Livraison offerte' }}</span>
            </label>
            <button pButton type="button" severity="danger" [outlined]="true" size="small" label="Retirer"
                    class="liv-retirer" [attr.aria-label]="'Retirer la zone ' + (z.nom || (i + 1))" (click)="retirer(i)"></button>
          </div>
        } @empty {
          <p class="wl-vide">Aucune zone pour l'instant.</p>
        }

        @if (zones().length < zonesMax) {
          @if (communesLibres().length) {
            <div>
              <p class="wl-label">Communes de Conakry, en un clic</p>
              <div class="liv-communes">
                @for (c of communesLibres(); track c) {
                  <button pButton type="button" size="small" severity="secondary" [outlined]="true" [label]="'Ajouter ' + c" (click)="ajouter(c)"></button>
                }
              </div>
            </div>
          }
          <div class="wl-actions">
            <button pButton type="button" severity="secondary" [outlined]="true" label="Ajouter une autre zone" (click)="ajouter('')"></button>
          </div>
        }
        <div class="wl-actions">
          <button pButton type="submit" label="Enregistrer la livraison" [loading]="store.occupe()" [disabled]="store.occupe()"></button>
        </div>
      </form>
      }
    </section>
  `,
})
export class LivraisonCarte implements OnInit {
  protected readonly store = inject(LivraisonStore);
  protected readonly active = signal(false);
  protected readonly zones = signal<ZoneLivraison[]>([]);
  protected readonly zonesMax = ZONES_MAX;
  protected readonly prixMax = PRIX_MAX;
  /** Communes pas encore dans la liste (même nom à la casse près). */
  protected readonly communesLibres = computed(() => {
    const pris = new Set(this.zones().map((z) => z.nom.trim().toLocaleLowerCase('fr')));
    return COMMUNES_CONAKRY.filter((c) => !pris.has(c.toLocaleLowerCase('fr')));
  });

  constructor() {
    toasterRetours(this.store.erreur, this.store.info);
    // La saisie repart de ce que le serveur a (au chargement et après chaque enregistrement).
    effect(() => {
      const l = this.store.livraison();
      if (!l) return;
      this.active.set(l.active);
      this.zones.set(l.zones.map((z) => ({ nom: z.nom, prix: Number(z.prix) })));
    });
  }

  ngOnInit(): void {
    void this.store.charger();
  }

  protected ajouter(nom: string): void {
    this.zones.update((zs) => [...zs, { nom, prix: 0 }]);
  }

  protected retirer(i: number): void {
    this.zones.update((zs) => zs.filter((_, j) => j !== i));
  }

  protected changer(i: number, champ: Partial<ZoneLivraison>): void {
    this.zones.update((zs) => zs.map((z, j) => (j === i ? { ...z, ...champ } : z)));
  }

  protected enregistrer(e: Event): void {
    e.preventDefault();
    void this.store.enregistrer(this.active(), this.zones());
  }

  protected lettres(n: number): string {
    return montantEnLettres(n);
  }
}
