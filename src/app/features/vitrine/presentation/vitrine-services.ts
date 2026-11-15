import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VitrineBandeau } from './vitrine-bandeau';
import { VitrineFonctions } from './vitrine-fonctions';

interface Service { id: string; titre: string; texte: string }

// Page Services : copie du gabarit Bizplan (image 2), palette du logo Walima (bleu nuit, bleu).
// Contenu tiré des règles métier de Walima. Photos : public/photos (Pexels, libres de droits).
@Component({
  selector: 'app-vitrine-services',
  imports: [RouterLink, VitrineBandeau, VitrineFonctions],
  styles: `
    :host { display: block; --nuit: #16306b; --bleu: #1b44bc; color: #16306b; }
    h2, h3, p { margin: 0; color: inherit; }
    .titre-m { font-family: 'Montserrat', 'Inter', sans-serif; font-weight: 800; }

    /* Introduction */
    .intro { display: flex; align-items: center; gap: 2.5rem; margin-bottom: 4.5rem; }
    .intro h2 { flex: 0 0 31%; color: var(--bleu); font-size: clamp(1.4rem, 2.6vw, 1.75rem); line-height: 1.15; }
    .intro .trait { align-self: stretch; width: 3px; background: var(--nuit); }
    .intro p { flex: 1; font-size: .8125rem; line-height: 1.7; color: #4a5a85; }

    .tete { text-align: center; margin-bottom: 2.25rem; }
    .tete small { display: block; font-size: .9375rem; color: var(--nuit); }
    .tete h2 { color: var(--bleu); font-size: clamp(1.4rem, 2.6vw, 1.6rem); text-transform: uppercase; letter-spacing: .01em; margin-top: .2rem; }

    /* Six cartes numérotées */
    .numeros { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.85rem 1.6rem; margin-bottom: 5rem; }
    .num { position: relative; display: grid; align-content: center; justify-items: center; gap: .9rem; text-align: center; padding: 2.25rem 1.75rem; min-height: 12.25rem; color: #fff; background: var(--bleu); }
    .num:nth-child(even) { background: var(--nuit); }
    .num > span { position: absolute; top: -.9rem; left: .9rem; display: grid; place-items: center; width: 3rem; height: 3rem; border-radius: 50%; background: #fff; color: var(--bleu); font-family: 'Montserrat', 'Inter', sans-serif; font-weight: 800; font-size: 1rem; box-shadow: 0 2px 8px rgb(22 48 107 / .2); }
    .num h3 { font-family: 'Montserrat', 'Inter', sans-serif; font-weight: 800; font-size: .9375rem; text-transform: uppercase; }
    .num p { font-size: .75rem; line-height: 1.7; max-width: 16rem; }

    /* Services phares */
    .phares { margin-bottom: 4.5rem; display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.6rem; }
    .image { position: relative; height: 13.5rem; overflow: hidden; }
    .image img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .5s ease; }
    .etiquette { position: absolute; left: 0; bottom: 1.1rem; display: inline-flex; align-items: center; background: var(--nuit); color: #fff; border-left: 4px solid var(--bleu); padding: .7rem 2rem .7rem .9rem; font-size: .9375rem; font-weight: 700; clip-path: polygon(0 0, calc(100% - 1rem) 0, 100% 50%, calc(100% - 1rem) 100%, 0 100%); }
    .phares p { margin: 1.1rem 0 .8rem; font-size: .75rem; line-height: 1.7; color: #6b7a9e; }
    .phares a { font-size: .8125rem; font-weight: 700; color: var(--nuit); }

    /* Survols */
    @media (prefers-reduced-motion: no-preference) {
      .num, .image, .phares article { transition: transform .3s ease, box-shadow .3s ease; }
      .num:hover { transform: translateY(-8px); box-shadow: 0 18px 36px rgb(22 48 107 / .3); }
      .num > span { transition: transform .35s ease, background-color .25s ease, color .25s ease; }
      .num:hover > span { transform: rotate(360deg) scale(1.1); background: #f0a030; color: #16306b; }
      .phares article:hover .image { box-shadow: 0 18px 36px rgb(22 48 107 / .3); }
      .phares article:hover .image img { transform: scale(1.08); }
      .etiquette { transition: padding-left .25s ease, background-color .25s ease; }
      .phares article:hover .etiquette { background: var(--bleu); padding-left: 1.4rem; }
      .phares a { display: inline-block; transition: color .2s ease, transform .2s ease; }
      .phares a:hover { color: var(--bleu); transform: translateX(5px); }
    }

    @media (max-width: 62rem) {
      .intro { flex-direction: column; align-items: flex-start; gap: 1rem; }
      .intro h2 { flex-basis: auto; }
      .intro .trait { display: none; }
      .numeros, .phares { grid-template-columns: 1fr; }
      .num:nth-child(n) { background: var(--bleu); }
      .num:nth-child(even) { background: var(--nuit); }
    }
  `,
  template: `
    <app-vitrine-bandeau titre="Nos services" />
    <div class="v-wrap">
      <div class="intro v-anim-g">
        <h2 class="titre-m">Tout pour l'argent de votre communauté</h2>
        <span class="trait" aria-hidden="true"></span>
        <p>
          Walima réunit au même endroit les tontines, l'épargne, les associations, les enveloppes
          budgétaires et le paiement QR, en francs guinéens et au-dessus du mobile money.
        </p>
      </div>

      <div class="tete v-anim">
        <small>Les services que nous proposons</small>
        <h2 class="titre-m">Ce que Walima fait pour vous</h2>
      </div>
      <div class="numeros">
        @for (s of services; track s.id; let i = $index) {
          <article class="v-anim num" [id]="s.id">
            <span>{{ i + 1 < 10 ? '0' + (i + 1) : i + 1 }}.</span>
            <h3>{{ s.titre }}</h3>
            <p>{{ s.texte }}</p>
          </article>
        }
      </div>

      <div class="tete v-anim">
        <small>Pour commencer</small>
        <h2 class="titre-m">Nos services phares</h2>
      </div>
      <div class="phares">
        @for (p of phares; track p.titre) {
          <article class="v-anim-z">
            <div class="image" aria-hidden="true"><img [src]="p.photo" alt="" loading="lazy" /><span class="etiquette">{{ p.titre }}</span></div>
            <p>{{ p.texte }}</p>
            <a routerLink="/connexion">Commencer →</a>
          </article>
        }
      </div>
    </div>
    <app-vitrine-fonctions />
  `,
})
export class VitrineServices {
  protected readonly services: Service[] = [
    { id: 'tontines', titre: 'Tontines', texte: 'Cotisez ensemble : chaque versement est enregistré et le tour de chacun est clair.' },
    { id: 'epargne', titre: 'Épargne', texte: 'Mettez de côté pour un projet, avec un objectif et une progression visibles.' },
    { id: 'associations', titre: 'Associations et ONG', texte: 'Une caisse commune et des comptes que tous les membres peuvent lire.' },
    { id: 'enveloppes', titre: 'Enveloppes budgétaires', texte: 'Un budget réservé à un usage précis, dépensé uniquement via WalimaPay.' },
    { id: 'qr', titre: 'Paiement QR', texte: 'Payez et encaissez sans espèces, en francs guinéens.' },
    { id: 'marchand', titre: 'Mode marchand', texte: 'Encaissez vos clients par QR et suivez vos ventes simplement.' },
  ];
  protected readonly phares = [
    { photo: 'photos/service-tontines.jpg', titre: 'Tontines', texte: 'Cotisez en groupe avec un séquestre : seul le système déclenche les versements.' },
    { photo: 'photos/service-epargne.jpg', titre: 'Épargne', texte: 'Un objectif, une barre de progression et des versements à votre rythme.' },
    { photo: 'photos/service-qr.jpg', titre: 'Paiement QR', texte: 'Un code à scanner suffit, sans espèces et sans erreur de montant.' },
  ];
}
