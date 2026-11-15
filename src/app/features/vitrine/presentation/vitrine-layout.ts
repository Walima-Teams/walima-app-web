import { Component, HostListener, ViewEncapsulation, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { CONTACT, LIEN_TELECHARGEMENT } from './vitrine-contact';

// Coque commune du site vitrine : en-tête flottant, menu mobile, barre du bas, pied de page, WhatsApp.
// Mise en page reprise de digirise-academy.com/fr ; palette Walima. Styles globaux (pas d'encapsulation)
// car les pages enfants utilisent les classes .wrap, .section, .b, .eyebrow.
@Component({
  selector: 'app-vitrine-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  encapsulation: ViewEncapsulation.None,
  styles: `
    .vitrine {
      --nav: #16306b; --nav-fonce: #0b1a40; --accent: #1b44bc; --accent-2: #3f6ae0; --or: #f0a030;
      font-family: 'Source Sans 3', 'Segoe UI', system-ui, sans-serif;
      display: flex; min-height: 100vh; flex-direction: column; padding-bottom: 4.25rem;
    }
    .vitrine main { flex: 1; }
    .vitrine main.interne { padding-top: 6rem; }
    .vitrine section[id] { scroll-margin-top: 5rem; }
    .vitrine h1, .vitrine h2, .vitrine h3, .vitrine .titre { font-family: 'Montserrat', 'Segoe UI', Arial, sans-serif; letter-spacing: -0.02em; line-height: 1.15; font-weight: 800; margin: 0; }
    .vitrine .wrap { width: 100%; max-width: 72rem; margin: 0 auto; padding-inline: 1rem; box-sizing: border-box; }
    .vitrine .section { padding-block: 3.5rem; }
    .vitrine .eyebrow { display: inline-flex; align-items: center; gap: .625rem; font: 800 .75rem/1rem 'Montserrat', sans-serif; letter-spacing: .18em; text-transform: uppercase; color: var(--or); }
    .vitrine .eyebrow::before { content: ''; width: 28px; height: 3px; border-radius: 2px; transform: rotate(-12deg); background: linear-gradient(135deg, var(--or), #e07a10); }

    /* boutons */
    .vitrine .b { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; padding: .75rem 1.25rem; border-radius: 1rem; font: 700 .875rem/1.25rem 'Source Sans 3', sans-serif; text-decoration: none; cursor: pointer; transition: transform .15s, background-color .15s, color .15s; border: 0; }
    .vitrine .b:hover { transform: translateY(-1px); }
    .vitrine .b-primaire { color: #fff; background: linear-gradient(135deg, var(--accent-2), var(--accent)); box-shadow: 0 14px 30px #1b44bc47; }
    .vitrine .b-fantome { color: #fff; border: 1px solid #ffffff59; background: transparent; }
    .vitrine .b-contour { color: var(--nav); background: var(--surface); border: 1.5px solid var(--nav); }
    .vitrine .b-contour:hover { background: var(--nav); color: #fff; }
    .vitrine .b-petit { padding: .5rem .875rem; font-size: .75rem; line-height: 1rem; border-radius: .75rem; }

    /* en-tête flottant */
    .vitrine .entete { position: sticky; top: .75rem; z-index: 30; height: 0; padding-inline: 1rem; }
    .vitrine .entete > .barre { max-width: 87.5rem; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem; border-radius: 20px; border: 1px solid transparent; transition: all .5s ease-out; box-sizing: border-box; position: relative; }
    .vitrine .entete.solide > .barre { background: var(--surface); border-color: var(--bordure); box-shadow: 0 10px 30px #132b5e1a; padding-block: .625rem; }
    .vitrine .entete img { height: 2.5rem; display: block; }
    .vitrine .entete .logo-fonce { display: none; }
    .vitrine .entete.solide .logo-clair { display: none; } .vitrine .entete.solide .logo-fonce { display: block; }
    .vitrine .liens { display: none; align-items: center; gap: 1.25rem; font-size: .875rem; }
    .vitrine .lien { display: inline-flex; align-items: center; gap: .25rem; padding: .25rem 0; font: 600 .9375rem/1.25rem 'Source Sans 3', sans-serif; color: #fff; text-decoration: none; background: none; border: 0; cursor: pointer; white-space: nowrap; }
    .vitrine .lien:hover, .vitrine .lien.actif { color: var(--or); }
    .vitrine .entete.solide .lien { color: var(--texte); }
    .vitrine .entete.solide .lien:hover, .vitrine .entete.solide .lien.actif { color: #e07a10; }
    .vitrine .deroulant { position: relative; }
    .vitrine .menu { position: absolute; top: calc(100% + .75rem); left: 0; min-width: 14rem; padding: .5rem; border-radius: 14px; border: 1px solid var(--bordure); background: var(--surface); box-shadow: 0 10px 30px #132b5e26; }
    .vitrine .menu a { display: block; padding: .5rem .75rem; border-radius: 8px; font: 600 .9375rem/1.25rem 'Source Sans 3', sans-serif; color: var(--texte); text-decoration: none; }
    .vitrine .menu a:hover { background: var(--fond); color: #e07a10; }
    .vitrine .burger { display: inline-grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 10px; border: 0; background: none; color: #fff; cursor: pointer; }
    .vitrine .entete.solide .burger { color: var(--texte); }
    .vitrine .panneau-mobile { position: absolute; top: calc(100% + .5rem); left: 0; right: 0; display: grid; gap: .25rem; padding: .75rem; border-radius: 20px; border: 1px solid var(--bordure); background: var(--surface); box-shadow: 0 10px 30px #132b5e26; }
    .vitrine .panneau-mobile a.l { padding: .75rem; border-radius: 10px; font: 600 1rem/1.25rem 'Source Sans 3', sans-serif; color: var(--texte); text-decoration: none; }
    .vitrine .panneau-mobile a.l:hover, .vitrine .panneau-mobile a.l.actif { background: var(--fond); color: #e07a10; }
    .vitrine .panneau-mobile .b { margin-top: .5rem; }

    /* barre du bas (mobile) */
    .vitrine .bas-nav { position: fixed; inset-inline: 0; bottom: 0; z-index: 30; display: grid; grid-template-columns: repeat(5, 1fr); padding: .375rem .25rem calc(.375rem + env(safe-area-inset-bottom)); border-top: 1px solid var(--bordure); background: var(--surface); box-shadow: 0 -6px 20px #132b5e14; }
    .vitrine .bas-nav a { display: grid; justify-items: center; gap: .125rem; padding: .25rem; border-radius: 10px; font: 600 .6875rem/1rem 'Source Sans 3', sans-serif; color: var(--discret); text-decoration: none; }
    .vitrine .bas-nav a span { font-size: 1.25rem; line-height: 1.5rem; }
    .vitrine .bas-nav a.actif { color: var(--accent); }

    /* pied de page */
    .vitrine footer.pied { margin-top: 5rem; padding: 3rem 0 1.5rem; background: var(--nav-fonce); color: #c9d2ea; font-size: .875rem; }
    .vitrine footer.pied .colonnes { display: grid; gap: 2rem; grid-template-columns: 1fr; }
    .vitrine footer.pied b.titre { display: block; margin-bottom: .625rem; color: var(--or); font-size: .875rem; }
    .vitrine footer.pied a { color: inherit; text-decoration: none; }
    .vitrine footer.pied a:hover { color: #fff; }
    .vitrine footer.pied .liste a { display: block; padding: .125rem 0; }
    .vitrine footer.pied address { font-style: normal; }
    .vitrine footer.pied address ul { margin: 0; padding: 0; list-style: none; display: grid; gap: .625rem; }
    .vitrine footer.pied address li { display: flex; align-items: flex-start; gap: .625rem; }
    .vitrine footer.pied address li a { word-break: break-all; }
    .vitrine .reseaux { display: flex; flex-wrap: wrap; gap: .625rem; margin-top: 1.25rem; }
    .vitrine .reseaux a { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 50%; border: 1px solid #ffffff26; background: #ffffff0d; transition: all .15s; }
    .vitrine .reseaux a:hover { border-color: var(--or); background: var(--or); color: #fff; }
    .vitrine footer.pied .copy { margin-top: 2rem; padding-top: 1rem; border-top: 1px solid #ffffff1a; font-size: .75rem; color: #8a97bd; }

    /* WhatsApp flottant */
    .vitrine .wa { position: fixed; right: 1.25rem; bottom: 5.5rem; z-index: 30; display: grid; place-items: center; width: 3.5rem; height: 3.5rem; border-radius: 50%; background: #25d366; color: #fff; box-shadow: 0 10px 25px #0000004d; transition: transform .15s; }
    .vitrine .wa:hover { transform: scale(1.05); }

    @media (min-width: 40rem) {
      .vitrine footer.pied .colonnes { grid-template-columns: repeat(2, 1fr); }
    }
    @media (min-width: 48rem) {
      .vitrine { padding-bottom: 0; }
      .vitrine .bas-nav { display: none; }
      .vitrine .wa { bottom: 1.25rem; }
    }
    @media (min-width: 64rem) {
      .vitrine .wrap { padding-inline: 1.5rem; }
      .vitrine .section { padding-block: 5rem; }
      .vitrine footer.pied .colonnes { grid-template-columns: 1.6fr 1fr 1fr 1.4fr; }
    }
    @media (min-width: 80rem) {
      .vitrine .entete > .barre { padding-inline: 1.25rem; }
      .vitrine .liens { display: flex; }
      .vitrine .burger, .vitrine .panneau-mobile { display: none; }
    }
    @media (prefers-reduced-motion: reduce) { .vitrine .b, .vitrine .entete > .barre, .vitrine .wa { transition: none; } }
  `,
  template: `
    <div class="vitrine">
      <header class="entete" [class.solide]="solide()">
        <div class="barre">
          <a routerLink="/" aria-label="Walima, accueil">
            <img class="logo-clair" src="walima_logo_horizontal_sombre.svg" alt="Walima" />
            <img class="logo-fonce" src="walima_logo_horizontal.svg" alt="Walima" />
          </a>

          <nav class="liens" aria-label="Navigation principale">
            <a class="lien" routerLink="/" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="actif">Accueil</a>
            <div class="deroulant">
              <button type="button" class="lien" [attr.aria-expanded]="menuServices()" aria-haspopup="menu" (click)="basculerServices($event)">
                Services
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              @if (menuServices()) {
                <div class="menu" role="menu" (click)="$event.stopPropagation()">
                  <a role="menuitem" routerLink="/" fragment="services">Tontines et épargne</a>
                  <a role="menuitem" routerLink="/" fragment="services">Associations</a>
                  <a role="menuitem" routerLink="/" fragment="services">Paiement QR</a>
                </div>
              }
            </div>
            <a class="lien" routerLink="/" fragment="tarifs">Tarifs</a>
            <a class="lien" routerLink="/a-propos" routerLinkActive="actif">À propos</a>
            <a class="lien" routerLink="/contact" routerLinkActive="actif">Contact</a>
            <a class="b b-primaire b-petit" routerLink="/connexion">Se connecter</a>
          </nav>

          <button type="button" class="burger" aria-label="Menu" [attr.aria-expanded]="menuMobile()" (click)="basculerMobile($event)">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
              @if (menuMobile()) { <path d="M6 6l12 12M18 6 6 18" /> } @else { <path d="M4 7h16M4 12h16M4 17h16" /> }
            </svg>
          </button>

          @if (menuMobile()) {
            <nav class="panneau-mobile" aria-label="Menu" (click)="$event.stopPropagation()">
              <a class="l" routerLink="/" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="actif">Accueil</a>
              <a class="l" routerLink="/" fragment="services">Services</a>
              <a class="l" routerLink="/" fragment="tarifs">Tarifs</a>
              <a class="l" routerLink="/a-propos" routerLinkActive="actif">À propos</a>
              <a class="l" routerLink="/contact" routerLinkActive="actif">Contact</a>
              <a class="b b-primaire" routerLink="/connexion">Se connecter</a>
              <a class="b b-contour" [href]="telechargement">Télécharger l'application</a>
            </nav>
          }
        </div>
      </header>

      <main [class.interne]="!accueil()"><router-outlet /></main>

      <footer class="pied">
        <div class="wrap">
          <div class="colonnes">
            <div>
              <a routerLink="/" aria-label="Walima, accueil"><img src="walima_logo_horizontal_sombre.svg" alt="Walima" style="height: 3rem" /></a>
              <p style="margin: 1rem 0 0; max-width: 20rem">Walima, finance communautaire pour la Guinée : tontines, épargne, associations et paiement QR.</p>
              @if (contact.facebook || contact.instagram) {
                <div class="reseaux">
                  @if (contact.facebook) {
                    <a [href]="contact.facebook" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V10H8v3h2.5v7h3v-7H16l.5-3h-3V8.5c0-.3.2-.5.5-.5z" /></svg>
                    </a>
                  }
                  @if (contact.instagram) {
                    <a [href]="contact.instagram" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17" cy="7" r=".8" fill="currentColor" /></svg>
                    </a>
                  }
                </div>
              }
            </div>
            <div class="liste">
              <b class="titre">Navigation</b>
              <a routerLink="/">Accueil</a>
              <a routerLink="/" fragment="services">Services</a>
              <a routerLink="/" fragment="tarifs">Tarifs</a>
              <a routerLink="/a-propos">À propos</a>
              <a routerLink="/contact">Contact</a>
            </div>
            <div class="liste">
              <b class="titre">Informations</b>
              <a routerLink="/connexion">Se connecter</a>
              <a [href]="telechargement">Télécharger l'application</a>
            </div>
            <address>
              <b class="titre">Contact</b>
              <ul>
                <li><span aria-hidden="true">📍</span><span>{{ contact.ville }}</span></li>
                @if (contact.telephone) {
                  <li><span aria-hidden="true">📞</span><a [href]="'tel:' + telBrut" aria-label="Appeler">{{ contact.telephone }}</a></li>
                }
                @if (contact.email) {
                  <li><span aria-hidden="true">✉️</span><a [href]="'mailto:' + contact.email" aria-label="Écrire un e-mail">{{ contact.email }}</a></li>
                }
              </ul>
            </address>
          </div>
          <div class="copy">© {{ annee }} Walima · Tous droits réservés</div>
        </div>
      </footer>

      @if (contact.whatsapp) {
        <a class="wa" [href]="'https://wa.me/' + contact.whatsapp" target="_blank" rel="noopener noreferrer" aria-label="Écrire sur WhatsApp" title="Écrire sur WhatsApp">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.2 17.3L2 22l4.8-1.2A11 11 0 1 0 20.5 3.5zM12 20a8.9 8.9 0 0 1-4.5-1.2l-.3-.2-2.8.7.7-2.7-.2-.3A8.9 8.9 0 1 1 12 20zm4.9-6.6c-.3-.1-1.6-.8-1.8-.9-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.6.1a7.3 7.3 0 0 1-3.6-3.1c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.7 3.1.6.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" /></svg>
        </a>
      }

      <nav class="bas-nav" aria-label="Navigation du bas">
        <a routerLink="/" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="actif"><span aria-hidden="true">🏠</span>Accueil</a>
        <a routerLink="/" fragment="services"><span aria-hidden="true">🤝</span>Services</a>
        <a routerLink="/" fragment="tarifs"><span aria-hidden="true">💰</span>Tarifs</a>
        <a routerLink="/a-propos" routerLinkActive="actif"><span aria-hidden="true">ℹ️</span>À propos</a>
        <a routerLink="/contact" routerLinkActive="actif"><span aria-hidden="true">✉️</span>Contact</a>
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
  protected readonly defile = signal(false);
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

  protected solide(): boolean {
    return this.defile() || !this.accueil() || this.menuMobile();
  }

  protected basculerServices(e: Event): void {
    e.stopPropagation();
    this.menuServices.update((v) => !v);
  }

  protected basculerMobile(e: Event): void {
    e.stopPropagation();
    this.menuMobile.update((v) => !v);
  }

  @HostListener('window:scroll')
  protected surDefilement(): void {
    this.defile.set(window.scrollY > 24);
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  protected fermer(): void {
    this.menuServices.set(false);
    this.menuMobile.set(false);
  }

  private estAccueil(url: string): boolean {
    return url.split(/[?#]/)[0] === '/';
  }
}
