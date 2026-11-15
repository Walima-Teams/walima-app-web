import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT, LIEN_TELECHARGEMENT } from './vitrine-contact';

@Component({
  selector: 'app-vitrine-a-propos',
  imports: [RouterLink],
  styles: `
    :host { display: block; }
    .intro { max-width: 46rem; }
    .intro h1 { margin-top: .625rem; font-size: 2.25rem; color: var(--texte); }
    .intro p { margin: 1rem 0 0; font-size: 1.125rem; color: var(--texte-doux); }
    .valeurs { margin-top: 2.5rem; display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); }
    .valeurs article { padding: 1.5rem; border-radius: 18px; border: 1px solid var(--bordure); background: var(--surface); }
    .valeurs h2 { font-size: 1.125rem; color: var(--texte); }
    .valeurs p { margin: .5rem 0 0; font-size: 15px; color: var(--discret); }
    .actions { margin-top: 2.5rem; display: flex; flex-wrap: wrap; gap: .75rem; }
  `,
  template: `
    <section class="section">
      <div class="wrap">
        <div class="intro">
          <span class="eyebrow">À propos</span>
          <h1>La finance communautaire, en toute clarté</h1>
          <p>
            Walima est une couche « grand livre » au-dessus du mobile money. Elle aide les familles,
            les tontines, les associations et les commerçants de Guinée à cotiser, épargner et payer
            par QR, en francs guinéens, avec des comptes que tous peuvent lire.
          </p>
        </div>
        <div class="valeurs">
          <article>
            <h2>Chaque versement est suivi</h2>
            <p>Les cotisations et les dépenses sont enregistrées et visibles par les membres du groupe.</p>
          </article>
          <article>
            <h2>Un séquestre par groupe</h2>
            <p>Seul le système déclenche les versements : personne ne peut vider la caisse seul.</p>
          </article>
          <article>
            <h2>Pensé pour tous</h2>
            <p>Grandes icônes, montants en chiffres et en lettres, annonces vocales en français.</p>
          </article>
        </div>
        <div class="actions">
          <a class="b b-primaire" routerLink="/connexion">Se connecter</a>
          <a class="b b-contour" [href]="telechargement">Télécharger l'application</a>
        </div>
      </div>
    </section>
  `,
})
export class VitrineAPropos {
  protected readonly telechargement = LIEN_TELECHARGEMENT;
}

@Component({
  selector: 'app-vitrine-contact-page',
  imports: [RouterLink],
  styles: `
    :host { display: block; }
    h1 { margin-top: .625rem; font-size: 2.25rem; color: var(--texte); }
    p.lead { max-width: 40rem; margin: 1rem 0 0; font-size: 1.125rem; color: var(--texte-doux); }
    ul { margin: 2rem 0 0; padding: 0; list-style: none; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); }
    li { display: flex; gap: .875rem; align-items: center; padding: 1.25rem; border-radius: 18px; border: 1px solid var(--bordure); background: var(--surface); }
    li .ico { display: grid; place-items: center; flex: none; width: 3rem; height: 3rem; border-radius: 1rem; font-size: 1.25rem; background: var(--fond); }
    li b { display: block; color: var(--texte); }
    li a, li span.v { color: var(--discret); text-decoration: none; word-break: break-all; }
    li a:hover { color: var(--accent); }
    .actions { margin-top: 2rem; }
  `,
  template: `
    <section class="section">
      <div class="wrap">
        <span class="eyebrow">Contact</span>
        <h1>Écrivez-nous</h1>
        <p class="lead">
          @if (aDesCoordonnees) {
            Une question sur Walima ? Choisissez le moyen le plus simple pour vous.
          } @else {
            Nos coordonnées seront publiées prochainement. En attendant, utilisez l'application.
          }
        </p>
        <ul>
          <li><span class="ico" aria-hidden="true">📍</span><div><b>Adresse</b><span class="v">{{ contact.ville }}</span></div></li>
          @if (contact.telephone) {
            <li><span class="ico" aria-hidden="true">📞</span><div><b>Téléphone</b><a [href]="'tel:' + telBrut">{{ contact.telephone }}</a></div></li>
          }
          @if (contact.whatsapp) {
            <li><span class="ico" aria-hidden="true">💬</span><div><b>WhatsApp</b><a [href]="'https://wa.me/' + contact.whatsapp" target="_blank" rel="noopener noreferrer">Écrire sur WhatsApp</a></div></li>
          }
          @if (contact.email) {
            <li><span class="ico" aria-hidden="true">✉️</span><div><b>E-mail</b><a [href]="'mailto:' + contact.email">{{ contact.email }}</a></div></li>
          }
        </ul>
        <div class="actions"><a class="b b-primaire" routerLink="/connexion">Se connecter</a></div>
      </div>
    </section>
  `,
})
export class VitrineContactPage {
  protected readonly contact = CONTACT;
  protected readonly telBrut = CONTACT.telephone.replace(/\s/g, '');
  protected readonly aDesCoordonnees = !!(CONTACT.telephone || CONTACT.whatsapp || CONTACT.email);
}
