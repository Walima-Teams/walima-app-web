import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { LigneGrille, UniteTarif } from '../../tarifs/data-access/tarif.model';
import { TarifsPublicsApi } from '../data-access/tarifs-publics.api';
import { CONTACT, LIEN_TELECHARGEMENT } from './vitrine-contact';

// Accueil : copie du gabarit Biztop (image 1), palette du logo Walima (bleu nuit, bleu, orange à la place du vert).
// Les photos du gabarit sont remplacées par des visuels dessinés en CSS (aucune photo fournie).
@Component({
  selector: 'app-vitrine-page',
  imports: [RouterLink, DecimalPipe, DatePipe],
  styles: `
    :host { display: block; --nuit: #16306b; --bleu: #1b44bc; --or: #f0a030; --fond: #f4f6fb; --doux: #4a5a85; }
    h1, h2, h3, p { margin: 0; color: inherit; }
    .section { padding: 5rem 0; }
    .fond { background: var(--fond); }
    h2 { font-size: clamp(1.75rem, 3.4vw, 2.5rem); line-height: 1.15; font-weight: 700; letter-spacing: -.01em; }
    h3 { font-size: 1.125rem; font-weight: 600; }
    .doux { color: var(--doux); font-size: .9375rem; line-height: 1.6; }

    /* Héros : navbar posée dessus, photo à droite (public/hero-accueil.jpg), texte à gauche */
    .hero { position: relative; display: flex; align-items: center; min-height: clamp(30rem, 48vw, 44rem); padding: 4rem 0; color: #fff; background: linear-gradient(90deg, var(--nuit) 0%, var(--nuit) 36%, rgb(22 48 107 / .6) 58%, rgb(22 48 107 / .12) 85%), url('/photos/accueil-hero.jpg') right center / auto 100% no-repeat, radial-gradient(60% 90% at 85% 40%, rgb(27 68 188 / .75), transparent 70%), var(--nuit); }
    .hero .v-wrap { width: min(100% - 2rem, 69.5rem); }
    .hero .texte { max-width: 44rem; }
    .puce { display: inline-flex; align-items: center; gap: .5rem; background: rgb(255 255 255 / .12); border-radius: 999px; padding: .3rem .8rem; font-size: .6875rem; margin-bottom: .75rem; }
    .puce i { width: .45rem; height: .45rem; border-radius: 50%; background: var(--or); }
    h1 { font-size: clamp(1.9rem, 4.3vw, 3.9rem); line-height: 1.06; font-weight: 700; text-transform: uppercase; }
    h1 em { font-style: normal; color: var(--or); }
    .hero .doux { color: rgb(255 255 255 / .7); max-width: 29rem; margin: 1.25rem 0 1.5rem; font-size: .9375rem; }
    .actions { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .appel { display: inline-flex; align-items: center; gap: .6rem; }
    .appel .rond { display: grid; place-items: center; width: 2.9rem; height: 2.9rem; border-radius: 50%; background: var(--or); color: var(--nuit); }
    .appel small { display: block; font-size: .625rem; opacity: .75; }
    .appel b { font-size: .9375rem; font-weight: 600; }
    /* Notre approche */
    .tete { display: grid; grid-template-columns: 1.1fr 1fr; gap: 2rem; align-items: end; margin-bottom: 2.5rem; }
    .tete h2 { margin-top: .75rem; max-width: 24rem; font-weight: 600; }
    .tete .doux { max-width: 26rem; justify-self: end; font-size: .75rem; }
    .offres { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem; }
    .offre { position: relative; border-radius: 1.5rem; padding: 2rem 2rem 5.5rem; min-height: 20.5rem; overflow: hidden; background: #fff; }
    .offre svg { width: 2.75rem; height: 2.75rem; color: var(--bleu); margin-bottom: 3.5rem; }
    .offre h3 { margin-bottom: .75rem; font-size: 1.3rem; font-weight: 500; line-height: 1.25; }
    .offre .doux { font-size: .8125rem; max-width: 16rem; }
    .offre.or { background: var(--or); }
    .offre.or svg { color: var(--nuit); }
    .offre.or .doux { color: rgb(22 48 107 / .8); }
    .offre.or::after { content: ''; position: absolute; right: -3rem; bottom: -3rem; width: 9rem; height: 9rem; border-radius: 50%; background: rgb(255 255 255 / .22); }
    .offre.nuit { background: var(--nuit); color: #fff; }
    .offre.nuit svg { color: var(--or); }
    .offre.nuit .doux { color: rgb(255 255 255 / .75); }
    .onglet { position: absolute; left: 0; bottom: 0; background: var(--fond); padding: .6rem .75rem 0 0; border-top-right-radius: 1.25rem; z-index: 1; }
    .onglet a { display: inline-block; background: #fff; color: var(--nuit); border-radius: 999px; padding: .5rem 1rem; font-size: .75rem; font-weight: 600; }
    .offre.or .onglet a { background: var(--or); }
    .offre.nuit .onglet a { background: var(--nuit); color: #fff; }
    .offre:not(.or):not(.nuit) .onglet a { background: var(--fond); }

    /* Qui sommes-nous */
    .propos { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5rem; align-items: stretch; }
    .propos > div:last-child { display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; }
    .media { display: grid; grid-template-columns: 1fr 2fr; gap: 1rem; }
    .media .grand { grid-column: 1 / -1; width: 100%; height: 100%; min-height: 16rem; object-fit: cover; border-radius: 1.25rem; }
    .media .coche { display: grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%; background: var(--nuit); color: var(--or); font-size: .8rem; font-weight: 700; }
    .media .stat { background: var(--or); border-radius: 1.25rem; padding: 1.25rem; display: grid; align-content: center; justify-items: center; text-align: center; gap: .25rem; min-height: 9rem; }
    .media .stat b { font-size: 2rem; }
    .media .stat span { font-size: .8125rem; font-weight: 500; }
    .media .tel { width: 100%; height: 100%; min-height: 9rem; object-fit: cover; border-radius: 1.25rem; }
    .propos h2 { margin: .75rem 0 1rem; }
    .propos > div:last-child > .v-btn { margin-top: 1.5rem; }
    .duo { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: 100%; }
    .duo > div { background: var(--fond); border-radius: 1rem; padding: 1.25rem; }
    .duo h3 { font-size: 1rem; margin-bottom: .6rem; }
    .duo .doux { font-size: .8125rem; }
    .etiquettes { display: flex; flex-wrap: wrap; gap: .4rem; }
    .etiquettes span { border: 1px solid rgb(22 48 107 / .2); border-radius: 999px; padding: .25rem .65rem; font-size: .6875rem; font-weight: 500; }

    /* Comment ça marche */
    .titre-section { margin-bottom: 2.5rem; }
    .titre-section h2 { margin-top: .75rem; }
    .etapes { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem; counter-reset: e; }
    .etapes li { background: #fff; border-radius: 1.25rem; padding: 1.75rem; }
    .etapes li:nth-child(2) { background: var(--or); }
    .etapes li:nth-child(3) { background: var(--nuit); color: #fff; }
    .etapes .num { display: inline-grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: 50%; background: var(--fond); font-weight: 700; margin-bottom: 1.5rem; color: var(--nuit); }
    .etapes li:nth-child(3) .num { background: var(--or); }
    .etapes h3 { margin-bottom: .5rem; }
    .etapes p { font-size: .875rem; line-height: 1.6; }
    .etapes li:nth-child(1) p { color: var(--doux); }
    .etapes li:nth-child(3) p { color: rgb(255 255 255 / .75); }

    /* Tarifs */
    .tarifs { background: var(--fond); border-radius: 1.25rem; padding: 1rem 1.5rem; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: .9375rem; }
    th, td { text-align: left; padding: .9rem .5rem; border-bottom: 1px solid rgb(22 48 107 / .12); }
    th { font-size: .75rem; text-transform: uppercase; letter-spacing: .04em; color: var(--doux); }
    tbody tr:last-child td { border-bottom: 0; }
    td:last-child, th:last-child { text-align: right; }
    td span { font-weight: 700; }
    td div { font-size: .75rem; color: var(--doux); margin-top: .2rem; }
    .avis { color: #b42318; }

    /* Appel à l'action */
    .appel-action { background: var(--nuit); color: #fff; border-radius: 1.5rem; padding: 3.5rem 2rem; text-align: center; background-image: radial-gradient(50% 120% at 90% 0, rgb(27 68 188 / .7), transparent 70%); }
    .appel-action .doux { color: rgb(255 255 255 / .75); margin: 1rem auto 1.75rem; max-width: 32rem; }
    .appel-action .actions { justify-content: center; }
    .lien-clair { border: 2px solid rgb(255 255 255 / .5); border-radius: 999px; padding: .6rem 1.2rem; font-size: .875rem; font-weight: 600; }

    /* Survols */
    @media (prefers-reduced-motion: no-preference) {
      .offre, .etapes li, .duo > div, .media > * { transition: transform .3s ease, box-shadow .3s ease; }
      .offre:hover, .etapes li:hover { transform: translateY(-8px); box-shadow: 0 18px 36px rgb(22 48 107 / .18); }
      .duo > div:hover, .media .stat:hover, .media .tel:hover { transform: translateY(-4px); box-shadow: 0 12px 26px rgb(22 48 107 / .14); }
      .media .grand { overflow: hidden; }
      .media .grand:hover { transform: scale(1.015); }
      .offre svg { transition: transform .3s ease; }
      .offre:hover svg { transform: translateY(-4px) scale(1.08); }
      .onglet a { transition: transform .2s ease, background-color .2s ease; }
      .onglet a:hover { transform: translateX(3px); background: var(--or); color: var(--nuit); }
      .appel .rond { transition: transform .25s ease; }
      .appel:hover .rond { transform: scale(1.1) rotate(-8deg); }
      .tarifs tbody tr { transition: background-color .2s ease; }
      .tarifs tbody tr:hover { background: rgb(27 68 188 / .06); }
      .lien-clair { transition: background-color .2s ease, color .2s ease, transform .2s ease; }
      .lien-clair:hover { background: #fff; color: var(--nuit); transform: translateY(-2px); }
    }

    @media (max-width: 62rem) {
      .propos, .tete { grid-template-columns: 1fr; }
      .tete .doux { justify-self: start; }
      .offres, .etapes { grid-template-columns: 1fr; }
    }
    @media (max-width: 40rem) {
      .section { padding: 3.5rem 0; }
      .duo { grid-template-columns: 1fr; }
    }
  `,
  template: `
    <section class="hero">
      <div class="v-wrap">
        <div class="texte v-entree">
          <span class="puce"><i></i>Finance communautaire pour la Guinée</span>
          <h1>L'argent de la<br /><em>communauté,</em><br />simple et clair</h1>
          <p class="doux">
            Walima aide les familles, les tontines, les associations et les commerçants de Guinée à
            cotiser, épargner et payer par QR, en francs guinéens, au-dessus du mobile money.
          </p>
          <div class="actions">
            <a class="v-btn sur-sombre" routerLink="/connexion">
              <span class="t">Se connecter</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m7 6 6 6-6 6M13 6l6 6-6 6" /></svg>
            </a>
            <a class="appel" [href]="'tel:' + telBrut">
              <span class="rond">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11 11 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z" /></svg>
              </span>
              <span><small>APPELEZ-NOUS</small><b>{{ contact.telephone }}</b></span>
            </a>
          </div>
        </div>
      </div>
    </section>

    <section class="section fond" id="services">
      <div class="v-wrap">
        <div class="tete v-anim-g">
          <div>
            <span class="v-eyebrow">Notre approche</span>
            <h2>L'essentiel pour gérer l'argent de votre communauté</h2>
          </div>
          <p class="doux">Cotiser, épargner et payer sans espèces, avec des comptes que tous les membres peuvent lire.</p>
        </div>
        <div class="v-anim offres">
          <article class="v-anim-g offre">
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="16" r="6" /><circle cx="34" cy="18" r="4.5" /><path d="M6 38c0-7 5-12 12-12s12 5 12 12M30 27c5-1 12 2 12 9" /></svg>
            <h3>Tontines et épargne</h3>
            <p class="doux">Cotisez ensemble, chaque versement est suivi.</p>
            <span class="onglet"><a routerLink="/services" fragment="tontines">En savoir plus</a></span>
          </article>
          <article class="v-anim-z offre or">
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 40h38M10 40V28M20 40V20M30 40V24M40 40V10" /><path d="m8 18 10-8 8 6 14-10" /></svg>
            <h3>Associations</h3>
            <p class="doux">Une caisse commune et des comptes que tous peuvent lire.</p>
            <span class="onglet"><a routerLink="/services" fragment="associations">En savoir plus</a></span>
          </article>
          <article class="v-anim-d offre nuit">
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="14" height="14" rx="2" /><rect x="28" y="6" width="14" height="14" rx="2" /><rect x="6" y="28" width="14" height="14" rx="2" /><path d="M28 28h5v5h-5zM38 28h4M28 38h4M37 36v6h5" /></svg>
            <h3>Paiement QR</h3>
            <p class="doux">Payez et encaissez sans espèces.</p>
            <span class="onglet"><a routerLink="/services" fragment="qr">En savoir plus</a></span>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="v-wrap propos">
        <div class="media v-anim-g" aria-hidden="true">
          <img class="grand" src="photos/accueil-equipe.jpg" alt="" loading="lazy" />
          <div class="stat"><span class="coche"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg></span><b>GNF</b><span>Tout en francs guinéens</span></div>
          <img class="tel" src="photos/accueil-reunion.jpg" alt="" loading="lazy" />
        </div>
        <div class="v-anim-d">
          <span class="v-eyebrow">Qui sommes-nous</span>
          <h2>Une solution complète pour votre communauté</h2>
          <p class="doux">
            Walima est une couche « grand livre » au-dessus du mobile money : elle ne remplace pas
            votre opérateur, elle rend l'argent du groupe lisible, suivi et sûr.
          </p>
          <a class="v-btn" routerLink="/a-propos">
            <span class="t">En savoir plus</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m7 6 6 6-6 6M13 6l6 6-6 6" /></svg>
          </a>
          <div class="duo v-anim">
            <div>
              <h3>Sécurité renforcée</h3>
              <p class="doux">PIN et code SMS pour les gros montants, et des versements déclenchés seulement par le système.</p>
            </div>
            <div>
              <h3>Pour tous</h3>
              <div class="etiquettes"><span>Tontines</span><span>Épargne</span><span>Associations</span><span>ONG</span><span>Commerçants</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section fond" id="comment-ca-marche">
      <div class="v-wrap">
        <div class="titre-section v-anim-g">
          <span class="v-eyebrow">Parcours</span>
          <h2>Comment ça marche</h2>
        </div>
        <ol class="etapes">
          <li class="v-anim-t">
            <div class="num">01</div>
            <h3>Créez votre compte</h3>
            <p>Avec votre numéro de téléphone, en quelques instants.</p>
          </li>
          <li class="v-anim-t">
            <div class="num">02</div>
            <h3>Rejoignez ou créez un groupe</h3>
            <p>Tontine, association ou épargne : chacun voit les mêmes comptes.</p>
          </li>
          <li class="v-anim-t">
            <div class="num">03</div>
            <h3>Cotisez et payez par QR</h3>
            <p>Chaque mouvement est enregistré, en francs guinéens.</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="section" id="tarifs" aria-labelledby="titre-tarifs">
      <div class="v-wrap">
        <div class="titre-section v-anim-g">
          <span class="v-eyebrow">Transparence</span>
          <h2 id="titre-tarifs">Nos tarifs</h2>
        </div>
        <div class="tarifs v-anim-z">
          @if (erreur()) {
            <p class="avis" role="alert">{{ erreur() }}</p>
          } @else if (grille() === null) {
            <p class="doux">Chargement des tarifs…</p>
          } @else {
            <table>
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Tarif</th>
                </tr>
              </thead>
              <tbody>
                @for (ligne of grille(); track ligne.cle) {
                  <tr>
                    <td>{{ ligne.libelle }}</td>
                    <td>
                      <span>{{ ligne.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }}</span>
                      @if (ligne.aVenir; as hausse) {
                        <div>
                          {{ hausse.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }} à partir du
                          {{ hausse.effectifLe | date: 'dd/MM/yyyy' }}
                        </div>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      </div>
    </section>

    <section class="section fond">
      <div class="v-wrap">
        <div class="appel-action v-anim-z">
          <span class="v-eyebrow">Prêt ?</span>
          <h2>Lancez-vous dès aujourd'hui</h2>
          <p class="doux">Connectez-vous ou téléchargez l'application pour gérer l'argent de votre communauté.</p>
          <div class="actions">
            <a class="v-btn sur-sombre" routerLink="/connexion">
              <span class="t">Se connecter</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m7 6 6 6-6 6M13 6l6 6-6 6" /></svg>
            </a>
            <a class="lien-clair" [href]="telechargement">Télécharger l'application</a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class VitrinePage implements OnInit {
  private readonly api = inject(TarifsPublicsApi);
  protected readonly grille = signal<LigneGrille[] | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly telechargement = LIEN_TELECHARGEMENT;
  protected readonly contact = CONTACT;
  protected readonly telBrut = CONTACT.telephone.replace(/\s/g, '');

  async ngOnInit(): Promise<void> {
    try {
      this.grille.set(await firstValueFrom(this.api.lire()));
    } catch (e) {
      this.erreur.set(messageDErreur(e));
    }
  }

  protected symbole(unite: UniteTarif): string {
    return unite === 'pourcent' ? '%' : 'GNF';
  }
}
