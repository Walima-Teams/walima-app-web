import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  ACCENTS,
  Arrondi,
  Largeur,
  ModeMenu,
  PreferencesService,
  TailleTexte,
  Theme,
} from '../../core/preferences/preferences.service';

interface Lien { lien: string; libelle: string; exact?: boolean }
interface Entree { libelle: string; icone: string; lien?: string; exact?: boolean; enfants?: Lien[] }
interface Section { titre: string; entrees: Entree[]; agent?: boolean }

const SECTIONS: Section[] = [
  {
    titre: 'Pilotage',
    entrees: [
      { libelle: 'Tableau de bord', lien: '/admin', exact: true, icone: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z' },
      {
        libelle: 'Analyse',
        icone: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
        enfants: [{ lien: '/mesures-succes', libelle: 'Mesures de succès' }],
      },
    ],
  },
  {
    titre: 'Vérification',
    agent: true, // seule section ouverte aux agents ; le reste est au super admin
    entrees: [
      { libelle: 'Associations', lien: '/associations', icone: 'M12 3 4 6v6c0 4.5 3.4 7.7 8 9 4.6-1.3 8-4.5 8-9V6ZM9 12l2 2 4-4' },
    ],
  },
  {
    titre: 'Configuration',
    entrees: [
      { libelle: 'Tarifs', lien: '/tarifs', icone: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5h.01' },
    ],
  },
];

const DISPOSITIONS: { valeur: ModeMenu; libelle: string; icone: string }[] = [
  { valeur: 'laterale', libelle: 'Menu à gauche', icone: 'M3 4h18v16H3zM9 4v16' },
  { valeur: 'repliee', libelle: 'Menu réduit', icone: 'M3 4h18v16H3zM7 4v16' },
  { valeur: 'horizontale', libelle: 'Menu en haut', icone: 'M3 4h18v16H3zM3 9h18' },
];

/** Sans accents ni majuscules, pour la recherche de pages. */
const simple = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/**
 * Coquille commune des pages admin : menu blanc aux liens bleus (à gauche, réduit
 * ou en haut), recherche de pages et panneau de personnalisation. Le menu et la
 * barre du haut sont fixes ; seule la zone de contenu défile.
 */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'panneau.set(false)' },
  styles: `
    :host { display: block; height: 100vh; overflow: hidden; }
    svg.i { width: 1.2rem; height: 1.2rem; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .coque { display: grid; grid-template-columns: 16.5rem minmax(0, 1fr); height: 100%; transition: grid-template-columns 0.2s; }
    .coque.repliee { grid-template-columns: 4.9rem minmax(0, 1fr); }
    .coque.horizontale { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); }

    /* Menu blanc, liens bleus */
    .menu { background: var(--surface); border-right: 1px solid var(--bordure); display: flex; flex-direction: column; padding: 1.25rem 0.9rem; overflow-y: auto; overflow-x: hidden; }
    .logo { display: block; padding: 0.25rem 0.6rem 1.25rem; }
    .logo img { height: 2rem; width: auto; display: block; }
    .section + .section { margin-top: 1.25rem; }
    .titre-section { font-size: 0.7rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--discret); padding: 0 0.75rem 0.5rem; }
    ul { list-style: none; margin: 0; padding: 0; }
    nav ul.entrees { display: flex; flex-direction: column; gap: 0.2rem; }
    .item { position: relative; }
    .entree { width: 100%; display: flex; align-items: center; gap: 0.7rem; padding: 0.65rem 0.75rem; border: 0; border-radius: calc(var(--rayon) * 0.75); background: transparent; color: var(--bleu); font: inherit; font-size: 0.95rem; font-weight: 500; text-align: left; text-decoration: none; white-space: nowrap; cursor: pointer; }
    .entree:hover { background: var(--bleu-clair); }
    .entree.actif { background: var(--bleu); color: #fff; font-weight: 600; box-shadow: 0 4px 12px color-mix(in srgb, var(--bleu) 35%, transparent); }
    .entree.parent-actif { background: var(--bleu-clair); font-weight: 600; }
    .libelle { flex: 1; }
    .chevron { width: 1rem; height: 1rem; transition: transform 0.2s; }
    .entree[aria-expanded='true'] .chevron { transform: rotate(180deg); }
    .sous { margin: 0.2rem 0 0.3rem 1.55rem; padding-left: 0.75rem; border-left: 2px solid var(--bordure); display: flex; flex-direction: column; gap: 0.15rem; }
    .sous a { display: block; padding: 0.5rem 0.75rem; border-radius: calc(var(--rayon) * 0.6); color: var(--bleu); font-size: 0.9rem; text-decoration: none; }
    .sous a:hover { background: var(--bleu-clair); }
    .sous a.actif { background: var(--bleu); color: #fff; font-weight: 600; }
    .pied { margin-top: auto; padding: 1rem 0.75rem 0; font-size: 0.75rem; color: var(--discret); white-space: nowrap; }

    /* Volées au survol : nom du lien, ou cadre des sous-liens (menu réduit et menu en haut) */
    .volee { display: none; position: absolute; z-index: 60; left: 100%; top: 0; padding-left: 0.6rem; }
    .volee-boite { min-width: 11rem; padding: 0.4rem; background: var(--surface); border: 1px solid var(--bordure); border-radius: var(--rayon); box-shadow: 0 12px 28px rgba(14, 19, 48, 0.18); }
    .volee-titre { margin: 0; padding: 0.4rem 0.7rem; font-size: 0.8rem; font-weight: 700; color: var(--texte); white-space: nowrap; }
    .volee-simple .volee-boite { padding: 0.55rem 0.8rem; font-size: 0.85rem; font-weight: 600; color: var(--texte); white-space: nowrap; }
    .volee a { display: block; padding: 0.5rem 0.7rem; border-radius: calc(var(--rayon) * 0.6); color: var(--bleu); font-size: 0.9rem; text-decoration: none; white-space: nowrap; }
    .volee a:hover { background: var(--bleu-clair); }
    .volee a.actif { background: var(--bleu); color: #fff; font-weight: 600; }

    /* Menu réduit : icônes seules */
    .repliee .menu { padding: 1.25rem 0.65rem; align-items: stretch; overflow: visible; }
    .repliee .logo { padding: 0.25rem 0 1.25rem; width: 2.6rem; overflow: hidden; align-self: center; }
    .repliee .logo img { height: 2rem; max-width: none; }
    .repliee .titre-section { height: 1px; padding: 0; margin: 0 0.5rem 0.75rem; background: var(--bordure); font-size: 0; }
    .repliee .libelle, .repliee .chevron, .repliee .sous, .repliee .pied { display: none; }
    .repliee .entree { justify-content: center; padding: 0.7rem; }
    .repliee .item:hover > .volee, .repliee .item:focus-within > .volee { display: block; }

    /* Menu en haut : barre de navigation au-dessus de la barre de titre */
    .horizontale .menu { flex-direction: row; align-items: center; gap: 1.25rem; padding: 0 1.75rem; height: 3.75rem; border-right: 0; border-bottom: 1px solid var(--bordure); overflow: visible; }
    .horizontale .logo { padding: 0; }
    .horizontale nav { display: flex; align-items: center; gap: 0.25rem; }
    .horizontale .section { display: flex; margin: 0; }
    .horizontale .titre-section, .horizontale .pied, .horizontale .sous, .horizontale .chevron { display: none; }
    .horizontale nav ul.entrees { flex-direction: row; }
    .horizontale .entree { padding: 0.5rem 0.9rem; }
    .horizontale .volee { left: 0; top: 100%; padding: 0.3rem 0 0; }
    .horizontale .item:hover > .volee, .horizontale .item:focus-within > .volee { display: block; }
    .horizontale .volee-simple { display: none !important; }

    .principal { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
    .haut { flex: none; display: flex; align-items: center; gap: 1rem; padding: 0 1.75rem; height: 4.25rem; background: var(--surface); border-bottom: 1px solid var(--bordure); }
    .haut h1 { margin: 0; font-size: 1.25rem; white-space: nowrap; }
    .recherche { position: relative; flex: 1; max-width: 28rem; margin: 0 auto; }
    .recherche svg { position: absolute; left: 0.9rem; top: 50%; transform: translateY(-50%); width: 1rem; height: 1rem; color: var(--discret); pointer-events: none; }
    .recherche input { width: 100%; padding: 0.55rem 1rem 0.55rem 2.5rem; font-size: 0.9rem; border-radius: 2rem; border: 1px solid var(--bordure); background: var(--fond); }
    .resultats { display: none; position: absolute; z-index: 70; left: 0; right: 0; top: calc(100% + 0.4rem); padding: 0.4rem; background: var(--surface); border: 1px solid var(--bordure); border-radius: var(--rayon); box-shadow: 0 12px 28px rgba(14, 19, 48, 0.18); }
    .recherche:focus-within .resultats { display: block; }
    .resultats a, .resultats p { display: block; margin: 0; padding: 0.5rem 0.75rem; border-radius: calc(var(--rayon) * 0.6); font-size: 0.9rem; text-decoration: none; }
    .resultats a { color: var(--bleu); }
    .resultats a:hover, .resultats a:focus-visible { background: var(--bleu-clair); }
    .resultats p { color: var(--discret); }
    .bouton-icone { display: grid; place-items: center; width: 2.4rem; height: 2.4rem; padding: 0; border: 1px solid var(--bordure); border-radius: calc(var(--rayon) * 0.8); background: var(--surface); color: var(--bleu); }
    .bouton-icone:hover { background: var(--bleu-clair); }
    .profil { display: flex; align-items: center; gap: 0.65rem; }
    .initiales { width: 2.4rem; height: 2.4rem; border-radius: 50%; background: var(--bleu); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 0.85rem; }
    .nom { font-size: 0.9rem; font-weight: 600; color: var(--texte); line-height: 1.2; }
    .role { display: block; font-size: 0.75rem; font-weight: 400; color: var(--discret); }
    main { flex: 1; min-height: 0; overflow-y: auto; padding: 1.75rem; display: flex; flex-direction: column; gap: 1.5rem; }
    .contenu { width: 100%; max-width: 80rem; margin: 0 auto; display: flex; flex-direction: column; gap: 1.5rem; }
    .pleine .contenu { max-width: none; }

    /* Panneau de personnalisation : glisse depuis le bord droit */
    .voile { position: fixed; inset: 0; z-index: 80; background: rgba(14, 19, 48, 0.4); opacity: 0; visibility: hidden; transition: opacity 0.2s, visibility 0.2s; }
    .voile.ouvert { opacity: 1; visibility: visible; }
    .reglages { position: fixed; z-index: 90; top: 0; right: 0; bottom: 0; width: min(21rem, 100vw); display: flex; flex-direction: column; background: var(--surface); border-left: 1px solid var(--bordure); box-shadow: -12px 0 32px rgba(14, 19, 48, 0.18); transform: translateX(100%); visibility: hidden; transition: transform 0.25s, visibility 0.25s; }
    .reglages.ouvert { transform: none; visibility: visible; }
    .reglages header { display: flex; align-items: center; justify-content: space-between; padding: 1rem 1.25rem; border-bottom: 1px solid var(--bordure); }
    .reglages h2 { margin: 0; font-size: 1.05rem; }
    .reglages .corps { flex: 1; overflow-y: auto; padding: 1rem 1.25rem; display: flex; flex-direction: column; gap: 1.4rem; }
    .reglages .pied-panneau { padding: 1rem 1.25rem; border-top: 1px solid var(--bordure); }
    fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
    legend { padding: 0; margin-bottom: 0.6rem; font-size: 0.8rem; font-weight: 700; color: var(--texte); }
    .choix { display: grid; grid-template-columns: repeat(auto-fit, minmax(5.2rem, 1fr)); gap: 0.5rem; }
    .choix button { display: flex; flex-direction: column; align-items: center; gap: 0.35rem; padding: 0.6rem 0.4rem; font-size: 0.78rem; font-weight: 600; color: var(--texte-doux); background: var(--surface); border: 1px solid var(--bordure); border-radius: calc(var(--rayon) * 0.8); }
    .choix button:hover { background: var(--bleu-clair); }
    .choix button[aria-pressed='true'] { border-color: var(--bleu); background: var(--bleu-clair); color: var(--bleu); box-shadow: inset 0 0 0 1px var(--bleu); }
    .pastilles { display: flex; gap: 0.6rem; flex-wrap: wrap; }
    .pastilles button { width: 2.2rem; height: 2.2rem; padding: 0; border-radius: 50%; border: 3px solid var(--surface); box-shadow: 0 0 0 1px var(--bordure); }
    .pastilles button[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--texte); }
    .interrupteur { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font-size: 0.9rem; color: var(--texte-doux); }
    .interrupteur input { width: 2.6rem; height: 1.4rem; accent-color: var(--bleu); }
    .ferme { width: 2rem; height: 2rem; padding: 0; border: 0; background: transparent; color: var(--discret); border-radius: 50%; }
    .ferme:hover { background: var(--bleu-clair); color: var(--bleu); }

    /* Petit écran : toujours une barre de liens en haut, quel que soit le choix */
    @media (max-width: 48rem) {
      .coque, .coque.repliee, .coque.horizontale { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr); }
      .menu, .repliee .menu, .horizontale .menu { flex-direction: row; align-items: center; height: auto; padding: 0.5rem 0.75rem; gap: 1rem; overflow-x: auto; overflow-y: hidden; border-right: 0; border-bottom: 1px solid var(--bordure); }
      .logo, .repliee .logo { padding: 0; width: auto; }
      nav, .section { display: flex; margin: 0; }
      nav ul.entrees { flex-direction: row; }
      .titre-section, .pied, .sous, .chevron, .volee { display: none !important; }
      .repliee .libelle { display: inline; }
      .repliee .entree { justify-content: flex-start; padding: 0.65rem 0.75rem; }
      .nom, .role, .recherche { display: none; }
      .haut { padding: 0 1rem; }
      .haut h1 { flex: 1; }
      main { padding: 1rem; }
    }
  `,
  template: `
    <div class="coque" [class]="p().menu + (p().largeur === 'pleine' ? ' pleine' : '')">
      <aside class="menu">
        <a class="logo" routerLink="/admin" aria-label="Walima, accueil">
          <img [src]="p().theme === 'sombre' ? 'walima_logo_horizontal_sombre.svg' : 'walima_logo_horizontal.svg'" alt="Walima" />
        </a>
        <nav aria-label="Menu principal">
          @for (s of sections(); track s.titre) {
            <div class="section">
              <div class="titre-section">{{ s.titre }}</div>
              <ul class="entrees">
                @for (e of s.entrees; track e.libelle) {
                  <li class="item">
                    @if (e.enfants; as enfants) {
                      <button
                        type="button"
                        class="entree"
                        [class.parent-actif]="parentActif(e)"
                        [attr.aria-expanded]="estOuvert(e)"
                        (click)="basculer(e)"
                      >
                        <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="e.icone" /></svg>
                        <span class="libelle">{{ e.libelle }}</span>
                        <svg class="i chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                      </button>
                      @if (estOuvert(e)) {
                        <div class="sous">
                          @for (l of enfants; track l.lien) {
                            <a [routerLink]="l.lien" [class.actif]="actif(l)">{{ l.libelle }}</a>
                          }
                        </div>
                      }
                      <div class="volee">
                        <div class="volee-boite">
                          <p class="volee-titre">{{ e.libelle }}</p>
                          @for (l of enfants; track l.lien) {
                            <a [routerLink]="l.lien" [class.actif]="actif(l)">{{ l.libelle }}</a>
                          }
                        </div>
                      </div>
                    } @else {
                      <a
                        class="entree"
                        [routerLink]="e.lien"
                        [class.actif]="actif({ lien: e.lien!, libelle: e.libelle, exact: e.exact })"
                        [attr.aria-label]="e.libelle"
                      >
                        <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="e.icone" /></svg>
                        <span class="libelle">{{ e.libelle }}</span>
                      </a>
                      <div class="volee volee-simple" aria-hidden="true">
                        <div class="volee-boite">{{ e.libelle }}</div>
                      </div>
                    }
                  </li>
                }
              </ul>
            </div>
          }
        </nav>
        <div class="pied">Administration Walima</div>
      </aside>

      <div class="principal">
        <header class="haut">
          <h1>{{ titre() }}</h1>
          <div class="recherche" role="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              placeholder="Rechercher une page…"
              aria-label="Rechercher une page"
              autocomplete="off"
              [value]="requete()"
              (input)="requete.set($any($event.target).value)"
              (keydown.enter)="ouvrirPremier()"
            />
            @if (requete().trim()) {
              <div class="resultats">
                @for (l of resultats(); track l.lien) {
                  <a [routerLink]="l.lien" (click)="requete.set('')">{{ l.libelle }}</a>
                } @empty {
                  <p>Aucune page trouvée.</p>
                }
              </div>
            }
          </div>
          <button type="button" class="bouton-icone" aria-label="Personnaliser l'affichage" title="Personnaliser l'affichage" (click)="panneau.set(true)">
            <svg class="i" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
          </button>
          <div class="profil">
            <span class="initiales" aria-hidden="true">{{ initiales() }}</span>
            <span class="nom">
              {{ auth.user()?.firstName }} {{ auth.user()?.lastName }}
              <span class="role">{{ auth.estAdmin() ? 'Super administrateur' : 'Agent de vérification' }}</span>
            </span>
          </div>
          <button type="button" class="btn" (click)="quitter()">Se déconnecter</button>
        </header>
        <main>
          <div class="contenu"><ng-content /></div>
        </main>
      </div>
    </div>

    <div class="voile" [class.ouvert]="panneau()" (click)="panneau.set(false)"></div>
    <aside
      class="reglages"
      [class.ouvert]="panneau()"
      role="dialog"
      aria-label="Personnalisation de l'affichage"
      [attr.inert]="panneau() ? null : ''"
    >
      <header>
        <h2>Personnaliser</h2>
        <button type="button" class="ferme" aria-label="Fermer" (click)="panneau.set(false)">
          <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <div class="corps">
        <fieldset>
          <legend>Disposition du menu</legend>
          <div class="choix">
            @for (d of dispositions; track d.valeur) {
              <button type="button" [attr.aria-pressed]="p().menu === d.valeur" (click)="prefs.modifier({ menu: d.valeur })">
                <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="d.icone" /></svg>
                {{ d.libelle }}
              </button>
            }
          </div>
        </fieldset>
        <fieldset>
          <legend>Thème</legend>
          <div class="choix">
            @for (t of themes; track t.valeur) {
              <button type="button" [attr.aria-pressed]="p().theme === t.valeur" (click)="prefs.modifier({ theme: t.valeur })">{{ t.libelle }}</button>
            }
          </div>
        </fieldset>
        <fieldset>
          <legend>Couleur d'accent</legend>
          <div class="pastilles">
            @for (a of accents; track a.cle) {
              <button
                type="button"
                [style.background]="a.couleur"
                [attr.aria-pressed]="p().accent === a.cle"
                [attr.aria-label]="a.libelle"
                [attr.title]="a.libelle"
                (click)="prefs.modifier({ accent: a.cle })"
              ></button>
            }
          </div>
        </fieldset>
        <fieldset>
          <legend>Taille du texte</legend>
          <div class="choix">
            @for (t of tailles; track t.valeur) {
              <button type="button" [attr.aria-pressed]="p().texte === t.valeur" (click)="prefs.modifier({ texte: t.valeur })">{{ t.libelle }}</button>
            }
          </div>
        </fieldset>
        <fieldset>
          <legend>Arrondi des cartes</legend>
          <div class="choix">
            @for (a of arrondis; track a.valeur) {
              <button type="button" [attr.aria-pressed]="p().arrondi === a.valeur" (click)="prefs.modifier({ arrondi: a.valeur })">{{ a.libelle }}</button>
            }
          </div>
        </fieldset>
        <fieldset>
          <legend>Largeur du contenu</legend>
          <div class="choix">
            @for (l of largeurs; track l.valeur) {
              <button type="button" [attr.aria-pressed]="p().largeur === l.valeur" (click)="prefs.modifier({ largeur: l.valeur })">{{ l.libelle }}</button>
            }
          </div>
        </fieldset>
        <label class="interrupteur">
          Animations
          <input type="checkbox" role="switch" [checked]="p().animations" (change)="prefs.modifier({ animations: $any($event.target).checked })" />
        </label>
      </div>
      <div class="pied-panneau">
        <button type="button" class="btn" (click)="prefs.reinitialiser()">Rétablir les réglages d'origine</button>
      </div>
    </aside>
  `,
})
export class AdminShell {
  readonly titre = input.required<string>();
  protected readonly auth = inject(AuthService);
  protected readonly prefs = inject(PreferencesService);
  private readonly router = inject(Router);

  protected readonly sections = computed(() => SECTIONS.filter((s) => s.agent || this.auth.estAdmin()));
  protected readonly dispositions = DISPOSITIONS;
  protected readonly accents = ACCENTS;
  protected readonly themes: { valeur: Theme; libelle: string }[] = [
    { valeur: 'clair', libelle: 'Clair' },
    { valeur: 'sombre', libelle: 'Sombre' },
  ];
  protected readonly tailles: { valeur: TailleTexte; libelle: string }[] = [
    { valeur: 'petit', libelle: 'Petit' },
    { valeur: 'normal', libelle: 'Normal' },
    { valeur: 'grand', libelle: 'Grand' },
  ];
  protected readonly arrondis: { valeur: Arrondi; libelle: string }[] = [
    { valeur: 'droit', libelle: 'Droit' },
    { valeur: 'normal', libelle: 'Normal' },
    { valeur: 'rond', libelle: 'Rond' },
  ];
  protected readonly largeurs: { valeur: Largeur; libelle: string }[] = [
    { valeur: 'centree', libelle: 'Centré' },
    { valeur: 'pleine', libelle: 'Pleine largeur' },
  ];

  protected readonly p = this.prefs.prefs;
  protected readonly panneau = signal(false);
  protected readonly requete = signal('');

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  private readonly ouverts = signal<ReadonlySet<string>>(new Set());

  protected readonly resultats = computed(() => {
    const q = simple(this.requete().trim());
    const liens: Lien[] = this.sections().flatMap((s) =>
      s.entrees.flatMap((e) => (e.enfants ?? (e.lien ? [{ lien: e.lien, libelle: e.libelle }] : []))),
    );
    return liens.filter((l) => simple(l.libelle).includes(q));
  });

  protected readonly initiales = computed(() => {
    const u = this.auth.user();
    return `${u?.firstName?.[0] ?? ''}${u?.lastName?.[0] ?? ''}`.toUpperCase() || 'W';
  });

  constructor() {
    // Chaque page recrée la coquille : le sous-menu de la page courante démarre ouvert.
    this.ouverts.set(
      new Set(SECTIONS.flatMap((s) => s.entrees).filter((e) => this.parentActif(e)).map((e) => e.libelle)),
    );
    effect(() => this.prefs.appliquer());
    inject(DestroyRef).onDestroy(() => this.prefs.retirer());
  }

  protected actif(l: Lien): boolean {
    const chemin = this.url().split(/[?#]/)[0];
    return l.exact ? chemin === l.lien : chemin === l.lien || chemin.startsWith(l.lien + '/');
  }

  protected parentActif(e: Entree): boolean {
    return !!e.enfants?.some((l) => this.actif(l));
  }

  protected estOuvert(e: Entree): boolean {
    return this.ouverts().has(e.libelle);
  }

  protected basculer(e: Entree): void {
    this.ouverts.update((o) => {
      const n = new Set(o);
      if (n.has(e.libelle)) n.delete(e.libelle);
      else n.add(e.libelle);
      return n;
    });
  }

  protected ouvrirPremier(): void {
    const premier = this.resultats()[0];
    if (!premier) return;
    this.requete.set('');
    void this.router.navigateByUrl(premier.lien);
  }

  protected quitter(): void {
    this.auth.deconnecter();
    void this.router.navigateByUrl('/connexion');
  }
}
