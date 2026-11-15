import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VitrineBandeau } from './vitrine-bandeau';
import { CONTACT, LIEN_TELECHARGEMENT } from './vitrine-contact';

// Pages « À propos » (copie du gabarit NovaClair, image 8) et « Contact » (même section de contact).
// Palette du logo Walima. Photos : public/photos (Pexels, libres de droits).
const STYLES_COMMUNS = `
  :host { display: block; --nuit: #16306b; --bleu: #1b44bc; --or: #f0a030; --doux: #4a5a85; color: var(--nuit); background: linear-gradient(#fff, #f6f8fc); }
  h1, h2, h3, p { margin: 0; color: inherit; }
  .section { padding: 4.5rem 0; }
  .tt { text-align: center; margin-bottom: 2.25rem; }
  .tt h2 { font-size: clamp(1.75rem, 3.4vw, 2.2rem); font-weight: 700; }
  .filet { width: 9rem; height: 2px; margin: .7rem auto; background: linear-gradient(90deg, transparent, var(--bleu), transparent); }
  .tt p { font-style: italic; font-weight: 500; color: var(--doux); }
  .tt p b { color: var(--nuit); }

  .duo { display: grid; grid-template-columns: 1fr 1fr; gap: 3.5rem; align-items: center; }
  .photo { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; border-radius: .75rem; box-shadow: 0 14px 34px rgb(22 48 107 / .22); }

  .contact h2 { font-size: 1.75rem; font-weight: 700; }
  .contact .filet { margin-left: 0; background: linear-gradient(90deg, var(--bleu), transparent); }
  .contact .sous { font-style: italic; font-weight: 500; color: var(--doux); }
  .contact .invite { margin-top: 1.25rem; font-size: .875rem; }
  .contact .photo { box-shadow: none; border-radius: .75rem; -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 28%); mask-image: linear-gradient(90deg, transparent 0, #000 28%); }
  .formulaire { display: grid; gap: .75rem; margin-top: 1rem; }
  .formulaire .deux { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
  .formulaire input, .formulaire textarea { width: 100%; box-sizing: border-box; padding: .8rem .9rem; font: inherit; font-size: .875rem; color: var(--nuit); background: #fff; border: 1px solid #dde3ef; border-radius: .35rem; }
  .formulaire textarea { min-height: 7.5rem; resize: vertical; }
  .formulaire button { justify-self: end; padding: .7rem 2.1rem; font: inherit; font-size: .875rem; font-weight: 600; color: #fff; background: var(--bleu); border: 0; border-radius: .35rem; cursor: pointer; }
  .liste { list-style: none; margin: 1.5rem 0 0; padding: 0; display: grid; gap: .6rem; font-size: .875rem; }
  .liste li { display: flex; align-items: center; gap: .5rem; }
  .liste svg { color: var(--bleu); flex: none; }
  .liste a { color: var(--bleu); }

  @media (prefers-reduced-motion: no-preference) {
    .formulaire input, .formulaire textarea { transition: border-color .2s ease, box-shadow .2s ease; }
    .formulaire input:focus, .formulaire textarea:focus { outline: 0; border-color: var(--bleu); box-shadow: 0 0 0 3px rgb(27 68 188 / .18); }
    .formulaire button { transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease; }
    .formulaire button:hover { transform: translateY(-2px); background: var(--nuit); box-shadow: 0 8px 18px rgb(22 48 107 / .3); }
    .photo { transition: transform .4s ease, box-shadow .4s ease; }
    .photo:hover { transform: translateY(-5px); box-shadow: 0 22px 44px rgb(22 48 107 / .28); }
  }
  @media (max-width: 48rem) {
    .section { padding: 3rem 0; }
    .duo { grid-template-columns: 1fr; gap: 2rem; }
    .formulaire .deux { grid-template-columns: 1fr; }
    .contact .photo { -webkit-mask-image: none; mask-image: none; }
  }
`;

const FORMULAIRE = `
  <h2>Contactez-nous</h2>
  <div class="filet"></div>
  <p class="sous">Parlons de votre communauté</p>
  <p class="invite">Prêt à démarrer ? Écrivez-nous dès aujourd'hui, nous vous répondons dès que possible.</p>
  <form class="formulaire" (submit)="envoyer($event, nom.value, email.value, message.value)">
    <div class="deux">
      <input #nom name="nom" placeholder="Nom" aria-label="Nom" required autocomplete="name" />
      <input #email name="email" type="email" placeholder="E-mail" aria-label="E-mail" required autocomplete="email" />
    </div>
    <textarea #message name="message" placeholder="Message" aria-label="Message" required></textarea>
    <button type="submit">Envoyer</button>
  </form>
`;

@Component({
  selector: 'app-vitrine-a-propos',
  imports: [RouterLink],
  styles: `
    ${STYLES_COMMUNS}
    .hero { display: grid; align-content: center; min-height: 28rem; padding: 4rem 0; color: #fff; background: linear-gradient(90deg, rgb(27 68 188 / .95) 0%, rgb(22 48 107 / .8) 38%, rgb(22 48 107 / .15) 68%), url('/photos/apropos-hero.jpg') center 40% / cover no-repeat, var(--nuit); }
    .hero h1 { max-width: 28rem; font-size: clamp(2rem, 4.2vw, 3.1rem); line-height: 1.12; font-weight: 700; text-shadow: 0 2px 12px rgb(0 0 0 / .25); }
    .hero .filet-h { width: 17rem; max-width: 100%; height: 2px; margin: 1rem 0; background: linear-gradient(90deg, rgb(255 255 255 / .85), transparent); }
    .hero p { font-size: 1.0625rem; color: rgb(255 255 255 / .92); }
    .bouton { display: inline-block; margin-top: 1.75rem; padding: .8rem 1.5rem; font-size: .875rem; font-weight: 600; color: var(--nuit); background: #fff; border-radius: .3rem; box-shadow: 0 6px 18px rgb(0 0 0 / .2); }

    .cartes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.9rem; }
    .service { background: #fff; border-radius: .6rem; overflow: hidden; box-shadow: 0 6px 22px rgb(22 48 107 / .12); }
    .service .image { height: 12.5rem; overflow: hidden; }
    .service .image img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .service .corps { padding: 1.1rem 1.25rem 1.4rem; }
    .service h3 { font-size: 1.0625rem; font-weight: 600; padding-bottom: .5rem; border-bottom: 1px solid #e3e8f3; margin-bottom: .6rem; }
    .service p { font-size: .8125rem; color: var(--doux); }

    .propos .gauche .tt { margin-bottom: 1.5rem; }
    .propos .gauche p { font-size: .9375rem; line-height: 1.75; color: var(--doux); }
    .propos .gauche p + p { margin-top: 1rem; }
    .actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1.5rem; }
    .actions a { padding: .7rem 1.4rem; font-size: .875rem; font-weight: 600; border-radius: .35rem; }
    .actions .plein { color: #fff; background: var(--bleu); }
    .actions .vide { color: var(--nuit); border: 1px solid #c9d2e8; background: #fff; }

    @media (prefers-reduced-motion: no-preference) {
      .service { transition: transform .3s ease, box-shadow .3s ease; }
      .service:hover { transform: translateY(-8px); box-shadow: 0 18px 38px rgb(22 48 107 / .22); }
      .service .image img { transition: transform .5s ease; }
      .service:hover .image img { transform: scale(1.08); }
      .bouton { transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease; }
      .bouton:hover { transform: translateY(-3px); background: var(--or); box-shadow: 0 12px 24px rgb(0 0 0 / .3); }
      .actions a { transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease; }
      .actions a:hover { transform: translateY(-2px); box-shadow: 0 8px 18px rgb(22 48 107 / .22); }
      .actions .plein:hover { background: var(--nuit); }
    }
    @media (max-width: 62rem) { .cartes { grid-template-columns: 1fr; } }
  `,
  template: `
    <section class="hero">
      <div class="v-wrap v-entree">
        <h1>La finance communautaire, en toute clarté</h1>
        <div class="filet-h"></div>
        <p>Tontines, épargne et paiement QR pour toute la Guinée</p>
        <a class="bouton" routerLink="/services">Découvrir nos services</a>
      </div>
    </section>

    <section class="section">
      <div class="v-wrap">
        <div class="tt v-anim">
          <h2>Nos services</h2>
          <div class="filet"></div>
          <p>Des solutions pensées <b>pour votre communauté</b></p>
        </div>
        <div class="cartes">
          @for (s of services; track s.titre) {
            <article class="service v-anim-t">
              <div class="image"><img [src]="s.photo" alt="" loading="lazy" /></div>
              <div class="corps">
                <h3>{{ s.titre }}</h3>
                <p>{{ s.texte }}</p>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <section class="section propos">
      <div class="v-wrap duo">
        <div class="gauche v-anim-g">
          <div class="tt">
            <h2>À propos de nous</h2>
            <div class="filet"></div>
            <p>La finance communautaire, <b>en toute clarté</b></p>
          </div>
          <p>
            Walima est une couche « grand livre » au-dessus du mobile money. Elle aide les familles,
            les tontines, les associations et les commerçants de Guinée à cotiser, épargner et payer
            par QR, en francs guinéens, avec des comptes que tous peuvent lire.
          </p>
          <p>
            Nous ne remplaçons pas votre opérateur : nous rendons l'argent du groupe lisible, suivi et sûr.
            Chaque versement est enregistré, et seul le système déclenche les versements du séquestre.
          </p>
          <div class="actions">
            <a class="plein" routerLink="/connexion">Se connecter</a>
            <a class="vide" [href]="telechargement">Télécharger l'application</a>
          </div>
        </div>
        <img class="photo v-anim-r" src="photos/apropos-bureau.jpg" alt="" loading="lazy" />
      </div>
    </section>

    <section class="section contact">
      <div class="v-wrap duo">
        <div class="v-anim-g">${FORMULAIRE}</div>
        <img class="photo v-anim-r" src="photos/contact.jpg" alt="" loading="lazy" />
      </div>
    </section>
  `,
})
export class VitrineAPropos {
  protected readonly telechargement = LIEN_TELECHARGEMENT;
  protected readonly contact = CONTACT;
  protected readonly services = [
    { photo: 'photos/apropos-tontines.jpg', titre: 'Tontines et épargne', texte: 'Cotisez ensemble : chaque versement est suivi.' },
    { photo: 'photos/apropos-associations.jpg', titre: 'Associations et ONG', texte: 'Une caisse commune et des comptes que tous peuvent lire.' },
    { photo: 'photos/apropos-qr.jpg', titre: 'Paiement QR', texte: 'Payez et encaissez sans espèces, en francs guinéens.' },
  ];

  // shortcut: pas de point d'envoi côté serveur, le formulaire ouvre le client e-mail de l'utilisateur ; à remplacer par une route du back si besoin.
  protected envoyer(e: Event, nom: string, email: string, message: string): void {
    e.preventDefault();
    if (!this.contact.email) return;
    const corps = `${message}\n\n${nom} (${email})`;
    window.location.href = `mailto:${this.contact.email}?subject=${encodeURIComponent('Message depuis le site Walima')}&body=${encodeURIComponent(corps)}`;
  }
}

@Component({
  selector: 'app-vitrine-contact-page',
  imports: [VitrineBandeau],
  styles: `
    ${STYLES_COMMUNS}
    :host { padding-bottom: 1rem; }
    .section { padding-top: 0; }
  `,
  template: `
    <app-vitrine-bandeau titre="Contact" />
    <section class="section contact">
      <div class="v-wrap duo">
        <div class="v-anim-g">
          ${FORMULAIRE}
          <ul class="liste">
            <li>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
              {{ contact.ville }}
            </li>
            @if (contact.telephone) {
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z" /></svg>
                <a [href]="'tel:' + telBrut">{{ contact.telephone }}</a>
              </li>
            }
            @if (contact.whatsapp) {
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 1-13.4 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z" /></svg>
                <a [href]="'https://wa.me/' + contact.whatsapp" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a>
              </li>
            }
            @if (contact.email) {
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
                <a [href]="'mailto:' + contact.email">{{ contact.email }}</a>
              </li>
            }
          </ul>
        </div>
        <img class="photo v-anim-r" src="photos/contact.jpg" alt="" loading="lazy" />
      </div>
    </section>
  `,
})
export class VitrineContactPage {
  protected readonly contact = CONTACT;
  protected readonly telBrut = CONTACT.telephone.replace(/\s/g, '');

  // shortcut: pas de point d'envoi côté serveur, le formulaire ouvre le client e-mail de l'utilisateur ; à remplacer par une route du back si besoin.
  protected envoyer(e: Event, nom: string, email: string, message: string): void {
    e.preventDefault();
    if (!this.contact.email) return;
    const corps = `${message}\n\n${nom} (${email})`;
    window.location.href = `mailto:${this.contact.email}?subject=${encodeURIComponent('Message depuis le site Walima')}&body=${encodeURIComponent(corps)}`;
  }
}
