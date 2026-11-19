import { Component, input } from '@angular/core';

// Icônes « trait » de l'espace utilisateur (charte §7) : SVG en ligne, trait 2, extrémités rondes, couleur du texte.
@Component({
  selector: 'app-esp-icone',
  template: `
    <svg [attr.width]="taille()" [attr.height]="taille()" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      @switch (nom()) {
        @case ('accueil') { <path d="m3 11 9-8 9 8M5 10v10h14V10" /> }
        @case ('solde') { <path d="M3 7a2 2 0 0 1 2-2h13v4" /><path d="M3 7v11a2 2 0 0 0 2 2h14V9H5a2 2 0 0 1-2-2z" /><circle cx="16" cy="14.5" r="1" /> }
        @case ('tontines') { <circle cx="9" cy="8" r="3.2" /><circle cx="17" cy="9" r="2.4" /><path d="M3 19c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5M15 14c3-.4 6 1.4 6 4.6" /> }
        @case ('epargne') { <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" /> }
        @case ('retrait') { <path d="M12 4v12M7 11l5 5 5-5M5 20h14" /> }
        @case ('organisation') { <rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M10 21v-4h4v4" /> }
        @case ('commerce') { <path d="m4 9 1.5-5h13L20 9" /><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9" /><path d="M5 12v8h14v-8" /> }
        @case ('catalogue') { <path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="8.5" r="1.2" /> }
        @case ('commandes') { <path d="m3 7 9-4 9 4v10l-9 4-9-4V7z" /><path d="m3 7 9 4 9-4M12 11v10" /> }
        @case ('ventes') { <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /> }
        @case ('fidelite') { <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" /> }
        @case ('admin') { <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" /><path d="m9 12 2 2 4-4" /> }
        @case ('cloche') { <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2z" /><path d="M10 20a2 2 0 0 0 4 0" /> }
        @case ('sortie') { <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /> }
        @case ('menu') { <path d="M4 7h16M4 12h16M4 17h16" /> }
        @case ('fermer') { <path d="M6 6l12 12M18 6 6 18" /> }
        @case ('recherche') { <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /> }
        @case ('retour') { <path d="M19 12H5M11 6l-6 6 6 6" /> }
        @case ('chevron') { <path d="m9 6 6 6-6 6" /> }
        @case ('site') { <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /> }
      }
    </svg>
  `,
  host: { style: 'display: inline-flex' },
})
export class EspIcone {
  readonly nom = input.required<string>();
  readonly taille = input(20);
}
