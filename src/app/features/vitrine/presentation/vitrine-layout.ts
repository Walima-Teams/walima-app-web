import { Component, HostListener, ViewEncapsulation, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { CONTACT, LIEN_TELECHARGEMENT } from './vitrine-contact';

// Coque commune du site vitrine : navbar, menu mobile, barre du bas, pied de page, WhatsApp.
// Gabarit Biztop (accueil) ; palette du logo Walima : bleu nuit #16306B, bleu #1B44BC, orange #F0A030.
// Styles globaux (pas d'encapsulation, classes préfixées v-) : les pages enfants utilisent v-wrap, v-eyebrow, v-btn.
@Component({
  selector: 'app-vitrine-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  encapsulation: ViewEncapsulation.None,
  styles: `
    .v-site {
      --nuit: #16306b;
      --bleu: #1b44bc;
      --or: #f0a030;
      --fond: #f4f6fb;
      font-family: 'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      color: var(--nuit);
      background: #fff;
    }
    .v-site a { color: inherit; text-decoration: none; }
    .v-wrap { width: min(100% - 2rem, 69.5rem); margin-inline: auto; }
    .v-eyebrow { display: inline-flex; align-items: center; gap: .4rem; font-size: .75rem; font-weight: 600; }
    .v-eyebrow::before { content: '✱'; }

    /* Bouton pilule à flèche (gabarit Biztop) */
    .v-btn { display: inline-flex; align-items: center; border: 2px solid var(--or); border-radius: 999px; padding: 3px; font-size: .875rem; font-weight: 600; background: transparent; }
    .v-btn .t { background: var(--or); color: var(--nuit); border-radius: 999px; padding: .6rem 1.2rem; }
    .v-btn svg { margin-inline: .6rem; color: var(--or); }
    .v-btn.sur-sombre { background: var(--nuit); color: #fff; }

    /* Navbar */
    html { scroll-padding-top: 6rem; }
    /* Navbar flottante : une pastille centrée qui reste visible au défilement, posée sur le haut des pages */
    .v-entete { position: sticky; top: .75rem; z-index: 30; height: 0; padding: 0 1rem; color: var(--nuit); }
    .v-barre { display: flex; align-items: center; gap: 1.25rem; min-height: 4.25rem; position: relative; padding: 0 .75rem 0 1.4rem; background: rgb(255 255 255 / .92); -webkit-backdrop-filter: blur(14px) saturate(1.4); backdrop-filter: blur(14px) saturate(1.4); border: 1px solid rgb(22 48 107 / .08); border-radius: 999px; box-shadow: 0 12px 34px rgb(22 48 107 / .2); }
    .v-barre .logo img { height: 2.1rem; display: block; }
    .v-liens { display: flex; align-items: center; gap: 2rem; margin-inline: auto; }
    .v-liens a, .v-liens button { font: inherit; font-size: .875rem; font-weight: 500; color: #fff; background: none; border: 0; cursor: pointer; display: inline-flex; align-items: center; gap: .25rem; padding: .5rem 0; }
    .v-liens a.actif { color: var(--or); }
    .v-deroulant { position: relative; }
    .v-sous { position: absolute; top: 100%; left: -.75rem; min-width: 12rem; background: #fff; border-radius: .75rem; padding: .5rem; box-shadow: 0 12px 32px rgb(22 48 107 / .25); display: grid; }
    .v-sous a { color: var(--nuit); padding: .6rem .75rem; border-radius: .5rem; }
    .v-sous a:hover { background: var(--fond); }
    .v-burger { display: none; margin-left: auto; background: none; border: 0; color: #fff; cursor: pointer; padding: .5rem; }
    .v-mobile { position: absolute; top: calc(100% + .6rem); left: 0; right: 0; background: var(--nuit); padding: 1rem; display: grid; gap: .25rem; border-radius: 1.25rem; box-shadow: 0 16px 40px rgb(22 48 107 / .3); }
    .v-mobile a { color: #fff; padding: .75rem .5rem; border-radius: .5rem; font-weight: 500; }
    .v-mobile a.actif { color: var(--or); }

    /* Pied de page */
    .v-pied { background: var(--nuit); color: #dbe3f7; padding-top: 3.5rem; }
    .v-pied-grille { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1.2fr; gap: 2.5rem; padding-bottom: 2.5rem; }
    .v-pied b { display: block; color: #fff; margin-bottom: 1rem; }
    .v-pied a, .v-pied p, .v-pied li { font-size: .875rem; line-height: 1.7; }
    .v-pied .col a { display: block; }
    .v-pied a:hover { color: var(--or); }
    .v-pied img { height: 2.5rem; margin-bottom: 1rem; }
    .v-pied address { font-style: normal; }
    .v-pied ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .5rem; }
    .v-pied li { display: flex; gap: .5rem; }
    .v-reseaux { display: flex; gap: .5rem; margin-top: 1rem; }
    .v-reseaux a { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; border: 1px solid rgb(255 255 255 / .3); border-radius: 50%; }
    .v-copyright { border-top: 1px solid rgb(255 255 255 / .15); padding: 1.25rem 1rem; text-align: center; font-size: .8125rem; }

    .v-whatsapp { position: fixed; right: 1.25rem; bottom: 1.25rem; z-index: 40; display: grid; place-items: center; width: 3.5rem; height: 3.5rem; border-radius: 50%; background: #25d366; color: #fff !important; box-shadow: 0 6px 18px rgb(0 0 0 / .25); }

    /* Pages intérieures (gabarit Bizplan) : barre de contact, navbar blanche, liens en capitales, pied avec filets pointillés */
    .interne:not(.accueil) .v-wrap { width: min(100% - 2rem, 64rem); }
    .interne .v-entete { background: transparent; }
    .interne .v-barre { min-height: 4.25rem; }
    .v-site .v-entete .v-barre { width: min(100% - 2rem, 62rem); }
    .interne .v-liens { gap: .15rem; }
    .interne .v-liens a, .interne .v-liens button { padding: .55rem .9rem; color: var(--nuit); text-transform: uppercase; font-size: .75rem; font-weight: 700; letter-spacing: .02em; border-radius: 999px; }
    .interne .v-liens a.actif { color: var(--bleu); background: rgb(27 68 188 / .1); }
    .interne .v-burger { color: var(--nuit); }
    .interne .v-pied { background: linear-gradient(rgb(22 48 107 / .93), rgb(22 48 107 / .93)), url('/photos/pied.jpg') center 30% / cover; }
    .interne .v-pied b { text-transform: uppercase; font-size: .875rem; padding-bottom: .7rem; border-bottom: 1px dotted rgb(255 255 255 / .4); }
    .interne .v-copyright { background: var(--bleu); border-top: 0; color: #fff; font-size: .6875rem; padding: .8rem 1rem; }

    /* Mouvement : survols, entrées au défilement variées, transitions de page (coupés si l'utilisateur réduit les animations) */
    @keyframes v-monte { from { opacity: 0; transform: translateY(1.75rem); } to { opacity: 1; transform: none; } }
    @keyframes v-gauche { from { opacity: 0; transform: translateX(-3.5rem); } to { opacity: 1; transform: none; } }
    @keyframes v-droite { from { opacity: 0; transform: translateX(3.5rem); } to { opacity: 1; transform: none; } }
    @keyframes v-zoom { from { opacity: 0; transform: scale(.86); } to { opacity: 1; transform: none; } }
    @keyframes v-bascule { from { opacity: 0; transform: perspective(900px) rotateX(38deg) translateY(2.5rem); } to { opacity: 1; transform: none; } }
    @keyframes v-revele { from { clip-path: inset(0 100% 0 0 round .75rem); } to { clip-path: inset(0 0 0 0 round .75rem); } }
    @keyframes v-descend { from { opacity: 0; transform: translateX(-50%) translateY(-2.5rem); } to { opacity: 1; transform: translateX(-50%); } }
    @keyframes v-page { from { opacity: 0; transform: translateY(1rem); } to { opacity: 1; transform: none; } }
    @keyframes v-flotte { from { transform: translate(0, 0) scale(1); } to { transform: translate(-2rem, -2.5rem) scale(1.18); } }
    @keyframes v-progres { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes v-pulse { 0% { box-shadow: 0 6px 18px rgb(0 0 0 / .25), 0 0 0 0 rgb(37 211 102 / .5); } 70%, 100% { box-shadow: 0 6px 18px rgb(0 0 0 / .25), 0 0 0 1.1rem rgb(37 211 102 / 0); } }
    @media (prefers-reduced-motion: no-preference) {
      .v-site a, .v-site button, .v-btn .t, .v-btn svg { transition: color .2s, background-color .2s, border-color .2s, transform .25s ease, box-shadow .25s ease; }
      .v-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgb(240 160 48 / .4); }
      .v-btn:hover svg { transform: translateX(4px); }
      .v-btn:hover .t { background: #f6b34f; }
      .v-btn .t { position: relative; overflow: hidden; }
      .v-btn .t::after { content: ''; position: absolute; top: 0; left: -70%; width: 40%; height: 100%; background: linear-gradient(100deg, transparent, rgb(255 255 255 / .6), transparent); transform: skewX(-20deg); }
      .v-btn:hover .t::after { left: 140%; transition: left .6s ease; }
      .interne .v-liens a:hover, .interne .v-liens button:hover { color: var(--bleu); background: rgb(27 68 188 / .08); }
      .interne .v-liens a.actif:hover { background: rgb(27 68 188 / .14); }
      .v-barre { animation: v-page .6s ease backwards; }
      .v-sous { animation: v-monte .2s ease backwards; }
      .v-sous a:hover { padding-left: 1rem; }
      .v-pied .col a:hover { transform: translateX(4px); }
      .v-reseaux a:hover { background: var(--or); border-color: var(--or); color: var(--nuit); transform: translateY(-3px); }
      .v-whatsapp { animation: v-pulse 2.4s infinite; }
      .v-whatsapp:hover { transform: scale(1.1); }

      /* Transition de page : la nouvelle page arrive en fondu */
      main > :not(router-outlet) { animation: v-page .5s ease backwards; }
      /* Entrée au chargement, en cascade */
      .v-entree > * { animation: v-monte .7s ease backwards; }
      .v-entree > :nth-child(2) { animation-delay: .1s; }
      .v-entree > :nth-child(3) { animation-delay: .2s; }
      .v-entree > :nth-child(4) { animation-delay: .3s; }
      /* Halo orange qui flotte sur les héros */
      .v-site .hero { position: relative; overflow: hidden; }
      .v-site .hero::after { content: ''; position: absolute; right: 12%; top: 14%; width: 18rem; height: 18rem; border-radius: 50%; background: radial-gradient(circle, rgb(240 160 48 / .32), transparent 68%); animation: v-flotte 7s ease-in-out infinite alternate; pointer-events: none; }
      /* Boîte du bandeau : tombe du haut */
      .v-site .boite { animation: v-descend .8s cubic-bezier(.2, .8, .2, 1) backwards; }

      @supports (animation-timeline: view()) {
        .v-anim, .v-anim-g, .v-anim-d, .v-anim-z, .v-anim-t, .v-anim-r { animation-timing-function: linear; animation-fill-mode: backwards; animation-timeline: view(); animation-range: entry calc(var(--i, 0) * 7%) entry calc(45% + var(--i, 0) * 7%); }
        .v-anim { animation-name: v-monte; }
        .v-anim-g { animation-name: v-gauche; }
        .v-anim-d { animation-name: v-droite; }
        .v-anim-z { animation-name: v-zoom; }
        .v-anim-t { animation-name: v-bascule; }
        .v-anim-r { animation-name: v-revele; animation-range: entry 0% entry 70%; }
        [class*='v-anim']:nth-child(2) { --i: 1; }
        [class*='v-anim']:nth-child(3) { --i: 2; }
        [class*='v-anim']:nth-child(4) { --i: 3; }
        [class*='v-anim']:nth-child(5) { --i: 4; }
        [class*='v-anim']:nth-child(6) { --i: 5; }
        .numeros > [class*='v-anim']:nth-child(odd) { animation-name: v-gauche; }
        .numeros > [class*='v-anim']:nth-child(even) { animation-name: v-droite; }
        /* Barre de progression de lecture en haut de page */
        .v-site::before { content: ''; position: fixed; top: 0; left: 0; right: 0; height: 3px; z-index: 60; background: linear-gradient(90deg, var(--bleu), var(--or)); transform-origin: 0 50%; transform: scaleX(0); animation: v-progres linear both; animation-timeline: scroll(root); }
      }
    }
    /* Barre du bas (mobile) */    .v-bas { display: none; }

    @media (max-width: 62rem) {
      .v-liens, .v-barre > .v-actions { display: none; }
      .v-burger { display: block; }
      .v-pied-grille { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 40rem) {
      .v-pied-grille { grid-template-columns: 1fr; }
      .v-site { padding-bottom: 4rem; }
      .v-whatsapp { bottom: 5rem; }
      .v-bas { display: flex; position: fixed; inset: auto 0 0 0; z-index: 35; background: #fff; border-top: 1px solid #dde3ef; }
      .v-bas a { flex: 1; display: grid; justify-items: center; gap: .1rem; padding: .5rem 0; font-size: .6875rem; font-weight: 600; color: var(--nuit); }
      .v-bas a.actif { color: var(--bleu); }
    }
  `,
  template: `
    <div class="v-site interne" [class.accueil]="accueil()">
      <header class="v-entete">
        <div class="v-wrap v-barre">
          <a class="logo" routerLink="/" aria-label="Walima, accueil">
            <img src="walima_logo_horizontal.svg" alt="Walima" />
          </a>

          <nav class="v-liens" aria-label="Navigation principale">
            <a routerLink="/" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="actif">Accueil</a>
            <a routerLink="/a-propos" routerLinkActive="actif">À propos</a>
            <div class="v-deroulant">
              <button type="button" [attr.aria-expanded]="menuServices()" aria-haspopup="menu" (click)="basculerServices($event)">
                Services
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              @if (menuServices()) {
                <div class="v-sous" role="menu" (click)="$event.stopPropagation()">
                  <a role="menuitem" routerLink="/services" fragment="tontines">Tontines</a>
                  <a role="menuitem" routerLink="/services" fragment="epargne">Épargne</a>
                  <a role="menuitem" routerLink="/services" fragment="associations">Associations</a>
                  <a role="menuitem" routerLink="/services" fragment="qr">Paiement QR</a>
                  <a role="menuitem" routerLink="/services">Tous les services</a>
                </div>
              }
            </div>
            <a routerLink="/tarifs" routerLinkActive="actif">Tarifs</a>
            <a routerLink="/contact" routerLinkActive="actif">Contact</a>
          </nav>

          <div class="v-actions">
            <a class="v-btn sur-sombre" routerLink="/connexion">
              <span class="t">Se connecter</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m7 6 6 6-6 6M13 6l6 6-6 6" /></svg>
            </a>
          </div>

          <button class="v-burger" type="button" aria-label="Menu" [attr.aria-expanded]="menuMobile()" (click)="basculerMobile($event)">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
              @if (menuMobile()) { <path d="M6 6l12 12M18 6 6 18" /> } @else { <path d="M4 7h16M4 12h16M4 17h16" /> }
            </svg>
          </button>

          @if (menuMobile()) {
            <nav class="v-mobile" aria-label="Menu" (click)="$event.stopPropagation()">
              <a routerLink="/" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="actif">Accueil</a>
              <a routerLink="/a-propos" routerLinkActive="actif">À propos</a>
              <a routerLink="/services" routerLinkActive="actif">Services</a>
              <a routerLink="/tarifs" routerLinkActive="actif">Tarifs</a>
              <a routerLink="/contact" routerLinkActive="actif">Contact</a>
              <a routerLink="/connexion">Se connecter</a>
              <a [href]="telechargement">Télécharger l'application</a>
            </nav>
          }
        </div>
      </header>

      <main><router-outlet /></main>

      <footer class="v-pied">
        <div class="v-wrap">
          <div class="v-pied-grille">
            <div class="col v-anim">
              <a routerLink="/" aria-label="Walima, accueil"><img src="walima_logo_horizontal_sombre.svg" alt="Walima" /></a>
              <p>Walima, finance communautaire pour la Guinée : tontines, épargne, associations et paiement QR.</p>
              @if (contact.facebook || contact.instagram) {
                <div class="v-reseaux">
                  @if (contact.facebook) {
                    <a [href]="contact.facebook" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V10H8v3h2.5v7h3v-7H16l.5-3h-3V8.5c0-.3.2-.5.5-.5z" /></svg>
                    </a>
                  }
                  @if (contact.instagram) {
                    <a [href]="contact.instagram" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r=".8" fill="currentColor" /></svg>
                    </a>
                  }
                </div>
              }
            </div>
            <div class="col v-anim">
              <b>Liens rapides</b>
              <a routerLink="/">Accueil</a>
              <a routerLink="/a-propos">À propos</a>
              <a routerLink="/services">Services</a>
              <a routerLink="/marche">Marché</a>
              <a routerLink="/tarifs" routerLinkActive="actif">Tarifs</a>
              <a routerLink="/faq">FAQ</a>
              <a routerLink="/contact">Contact</a>
            </div>
            <div class="col v-anim">
              <b>Services</b>
              <a routerLink="/services" fragment="tontines">Tontines</a>
              <a routerLink="/services" fragment="epargne">Épargne</a>
              <a routerLink="/services" fragment="associations">Associations</a>
              <a routerLink="/services" fragment="qr">Paiement QR</a>
              <a [href]="telechargement">Télécharger l'application</a>
            </div>
            <address class="v-anim">
              <b>Contact</b>
              <ul>
                <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg><span>{{ contact.ville }}</span></li>
                @if (contact.telephone) {
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z" /></svg><a [href]="'tel:' + telBrut" aria-label="Appeler">{{ contact.telephone }}</a></li>
                }
                @if (contact.email) {
                  <li><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg><a [href]="'mailto:' + contact.email" aria-label="Écrire un e-mail">{{ contact.email }}</a></li>
                }
              </ul>
            </address>
          </div>
        </div>
        <div class="v-copyright">© {{ annee }} Walima · Tous droits réservés</div>
      </footer>

      @if (contact.whatsapp) {
        <a class="v-whatsapp" [href]="'https://wa.me/' + contact.whatsapp" target="_blank" rel="noopener noreferrer" aria-label="Écrire sur WhatsApp" title="Écrire sur WhatsApp">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.2 17.3L2 22l4.8-1.2A11 11 0 1 0 20.5 3.5zM12 20a8.9 8.9 0 0 1-4.5-1.2l-.3-.2-2.8.7.7-2.7-.2-.3A8.9 8.9 0 1 1 12 20zm4.9-6.6c-.3-.1-1.6-.8-1.8-.9-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.6.1a7.3 7.3 0 0 1-3.6-3.1c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.7 3.1.6.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" /></svg>
        </a>
      }

      <nav class="v-bas" aria-label="Navigation du bas">
        <a routerLink="/" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="actif"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 9-8 9 8M5 10v10h14V10" /></svg>Accueil</a>
        <a routerLink="/services" routerLinkActive="actif"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>Services</a>
        <a routerLink="/tarifs" routerLinkActive="actif"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8L3 12z" /><circle cx="7.5" cy="8.5" r="1.2" /></svg>Tarifs</a>
        <a routerLink="/a-propos" routerLinkActive="actif"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>À propos</a>
        <a routerLink="/contact" routerLinkActive="actif"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>Contact</a>
      </nav>
    </div>
  `,
})
export class VitrineLayout {
  private readonly router = inject(Router);
  protected readonly contact = CONTACT;
  protected readonly telechargement = LIEN_TELECHARGEMENT;
  protected readonly telBrut = CONTACT.telephone.replace(/\s/g, '');
  protected readonly annee = new Date().getFullYear();
  protected readonly accueil = signal(this.estAccueil(this.router.url));
  protected readonly menuServices = signal(false);
  protected readonly menuMobile = signal(false);

  constructor() {
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe((e) => {
      this.accueil.set(this.estAccueil(e.urlAfterRedirects));
      this.menuServices.set(false);
      this.menuMobile.set(false);
    });
  }

  protected basculerServices(e: Event): void {
    e.stopPropagation();
    this.menuServices.update((v) => !v);
  }

  protected basculerMobile(e: Event): void {
    e.stopPropagation();
    this.menuMobile.update((v) => !v);
  }

  private estAccueil(url: string): boolean {
    return url.split(/[?#]/)[0] === '/';
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  protected fermer(): void {
    this.menuServices.set(false);
    this.menuMobile.set(false);
  }
}
