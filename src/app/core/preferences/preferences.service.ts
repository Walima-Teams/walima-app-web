import { Injectable, signal } from '@angular/core';

export type ModeMenu = 'laterale' | 'repliee' | 'horizontale';
export type Theme = 'clair' | 'sombre';
export type TailleTexte = 'petit' | 'normal' | 'grand';
export type Arrondi = 'droit' | 'normal' | 'rond';
export type Largeur = 'centree' | 'pleine';

export interface Preferences {
  menu: ModeMenu;
  theme: Theme;
  accent: string;
  texte: TailleTexte;
  arrondi: Arrondi;
  largeur: Largeur;
  animations: boolean;
}

/** Couleurs d'accent proposées ; la première est celle de la charte Walima. */
export const ACCENTS: { cle: string; libelle: string; couleur: string }[] = [
  { cle: 'walima', libelle: 'Bleu Walima', couleur: '#1b44bc' },
  { cle: 'indigo', libelle: 'Indigo', couleur: '#4f46e5' },
  { cle: 'violet', libelle: 'Violet', couleur: '#7c3aed' },
  { cle: 'vert', libelle: 'Vert', couleur: '#0f766e' },
  { cle: 'rose', libelle: 'Rose', couleur: '#be185d' },
];

const TAILLES: Record<TailleTexte, string> = { petit: '14.5px', normal: '16px', grand: '18px' };
const RAYONS: Record<Arrondi, string> = { droit: '0.3rem', normal: '0.75rem', rond: '1.3rem' };

export const PAR_DEFAUT: Preferences = {
  menu: 'laterale',
  theme: 'clair',
  accent: 'walima',
  texte: 'normal',
  arrondi: 'normal',
  largeur: 'centree',
  animations: true,
};

const CLE = 'walima.preferences';

/** Remet chaque champ à une valeur permise : un stockage altéré ne casse jamais l'affichage. */
export function assainir(brut: unknown): Preferences {
  const b = (brut && typeof brut === 'object' ? brut : {}) as Record<string, unknown>;
  const parmi = <T extends string>(v: unknown, permis: readonly T[], defaut: T): T =>
    permis.includes(v as T) ? (v as T) : defaut;
  return {
    menu: parmi(b['menu'], ['laterale', 'repliee', 'horizontale'], PAR_DEFAUT.menu),
    theme: parmi(b['theme'], ['clair', 'sombre'], PAR_DEFAUT.theme),
    accent: parmi(b['accent'], ACCENTS.map((a) => a.cle), PAR_DEFAUT.accent),
    texte: parmi(b['texte'], ['petit', 'normal', 'grand'], PAR_DEFAUT.texte),
    arrondi: parmi(b['arrondi'], ['droit', 'normal', 'rond'], PAR_DEFAUT.arrondi),
    largeur: parmi(b['largeur'], ['centree', 'pleine'], PAR_DEFAUT.largeur),
    animations: typeof b['animations'] === 'boolean' ? b['animations'] : PAR_DEFAUT.animations,
  };
}

/** Préférences d'affichage de l'utilisateur, gardées sur l'appareil et appliquées à la page. */
@Injectable({ providedIn: 'root' })
export class PreferencesService {
  readonly prefs = signal<Preferences>(this.lire());

  modifier(parties: Partial<Preferences>): void {
    this.prefs.update((p) => assainir({ ...p, ...parties }));
    try {
      localStorage.setItem(CLE, JSON.stringify(this.prefs()));
    } catch {
      // shortcut: stockage indisponible (navigation privée), le choix ne dure que la page ; à revoir si gênant.
    }
  }

  reinitialiser(): void {
    this.modifier({ ...PAR_DEFAUT });
  }

  /** Écrit les préférences sur la page (lit les signaux : à appeler dans un `effect`). */
  appliquer(): void {
    const p = this.prefs();
    const racine = document.documentElement;
    racine.dataset['theme'] = p.theme;
    racine.dataset['animations'] = p.animations ? 'oui' : 'non';
    racine.style.setProperty('--bleu', ACCENTS.find((a) => a.cle === p.accent)?.couleur ?? ACCENTS[0].couleur);
    racine.style.setProperty('--rayon', RAYONS[p.arrondi]);
    racine.style.fontSize = TAILLES[p.texte];
  }

  /** Quitte les pages admin : la vitrine et la connexion gardent la charte d'origine. */
  retirer(): void {
    const racine = document.documentElement;
    delete racine.dataset['theme'];
    delete racine.dataset['animations'];
    racine.style.removeProperty('--bleu');
    racine.style.removeProperty('--rayon');
    racine.style.removeProperty('font-size');
  }

  private lire(): Preferences {
    try {
      return assainir(JSON.parse(localStorage.getItem(CLE) ?? 'null'));
    } catch {
      return { ...PAR_DEFAUT };
    }
  }
}
