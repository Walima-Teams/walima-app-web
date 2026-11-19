import { Signal, effect, inject } from '@angular/core';
import { MessageService } from 'primeng/api';

/** Gravité d'un retour : fixe la couleur du toast (charte §9). */
export type Gravite = 'error' | 'success' | 'warn' | 'info';

const TITRES: Record<Gravite, string> = { error: 'Erreur', success: 'C’est fait', warn: 'Attention', info: 'Information' };
const DUREES: Record<Gravite, number> = { error: 6000, success: 4000, warn: 7000, info: 5000 };

/** Montre un retour en toast (`<p-toast>` global de `app.html`), visible où que l'on soit dans la page. */
export function annoncer(toast: MessageService, gravite: Gravite, detail: string): void {
  toast.add({ severity: gravite, summary: TITRES[gravite], detail, life: DUREES[gravite] });
}

/**
 * Toaste chaque nouveau message des signaux d'un store (à appeler dans un constructeur de composant).
 * Le message déjà présent à l'arrivée sur la page (reste d'une visite précédente) n'est pas rejoué.
 * Un même message redit deux fois de suite n'est revu que si le signal du store est créé avec
 * `{ equal: () => false }`.
 */
export function toasterRetours(erreur: Signal<string | null>, reussite?: Signal<string | null>): void {
  const toast = inject(MessageService);
  suivre(erreur, 'error', toast);
  if (reussite) suivre(reussite, 'success', toast);
}

/** Un état qui dure (retrait fermé, pièce expirée…) : affiché en encart dans la page ET annoncé en toast. */
export interface Etat {
  gravite: Gravite;
  texte: string;
}

/**
 * Toaste l'état à l'arrivée sur la page puis à chaque changement de texte (à appeler dans un constructeur).
 * Le même texte relu du serveur n'est pas annoncé deux fois pendant la visite.
 */
export function annoncerEtat(etat: Signal<Etat | null>): void {
  const toast = inject(MessageService);
  let dernier: string | null = null;
  effect(() => {
    const e = etat();
    if (!e || e.texte === dernier) return; // un rechargement passe par null : ne pas rejouer le même texte
    annoncer(toast, e.gravite, e.texte);
    dernier = e.texte;
  });
}

function suivre(source: Signal<string | null>, gravite: Gravite, toast: MessageService): void {
  let premier = true;
  effect(() => {
    const message = source();
    if (premier) {
      premier = false;
      return;
    }
    if (message) annoncer(toast, gravite, message);
  });
}
