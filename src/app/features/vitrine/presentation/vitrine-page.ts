import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { LigneGrille, UniteTarif } from '../../tarifs/data-access/tarif.model';
import { TarifsPublicsApi } from '../data-access/tarifs-publics.api';
import { LIEN_TELECHARGEMENT } from './vitrine-contact';


// Mise en page reprise de digirise-academy.com/fr (tailles, rayons, ombres, grilles) ; palette Walima.
@Component({
  selector: 'app-vitrine-page',
  imports: [RouterLink, DecimalPipe, DatePipe],
  styles: `
    :host { display: block; }
    /* héros */
    .heros { position: relative; display: flex; flex-direction: column; justify-content: center; min-height: 560px; padding: 7rem 0 5rem; color: #fff; background: var(--nav-fonce); overflow: hidden; }
    .heros::before { content: ''; position: absolute; inset: 0; background:
      radial-gradient(60% 80% at 85% 20%, #3f6ae055, transparent 70%),
      linear-gradient(100deg, #081434f5 0%, #0b1a40e6 42%, #132b5e9e 72%, #1f4aa06b 100%); }
    .heros::after { content: ''; position: absolute; inset-inline: 0; bottom: 0; height: 10rem; background: linear-gradient(to top, #081434cc, transparent); }
    .heros .wrap { position: relative; z-index: 1; display: grid; gap: 2.5rem; align-items: center; }
    .heros h1 { margin-top: 18px; max-width: 640px; font-size: 40px; color: #fff; }
    .souligne { position: relative; white-space: nowrap; }
    .souligne::before { content: ''; position: absolute; inset-inline: 0; bottom: .05em; height: .18em; transform: skewX(-12deg); border-radius: 4px; background: linear-gradient(135deg, var(--or), #e07a10); }
    .souligne span { position: relative; }
    .heros p.intro { margin: 1.25rem 0 2rem; max-width: 540px; font-size: 19px; color: #d9e0f2; }
    .actions { display: flex; flex-wrap: wrap; gap: .75rem; }
    dl.chiffres { margin: 2.25rem 0 0; display: flex; flex-wrap: wrap; gap: 1rem 2.25rem; }
    dl.chiffres dd { margin: 0; font: 800 34px/1.25 'Montserrat', sans-serif; color: #fff; }
    dl.chiffres dt { font-size: .875rem; color: #b9c4e0; }
    .maquette { position: relative; display: none; height: 340px; }
    .mq { position: absolute; background: #fff; color: #1a2233; border-radius: 18px; padding: 1rem; box-shadow: 0 30px 60px #00000059; box-sizing: border-box; }
    .mq h3 { color: var(--nav); font-size: 1.125rem; }
    .mq small { color: #5b6478; }
    .mq-1 { left: 10px; top: 70px; width: 300px; transform: rotate(-6deg); }
    .mq-2 { left: 120px; top: 30px; width: 300px; transform: rotate(3deg); z-index: 2; }
    .mq-3 { left: 210px; top: 262px; width: 260px; transform: rotate(-2deg); z-index: 3; display: flex; align-items: center; gap: .75rem; padding: .75rem 1rem; }
    .vignette { position: relative; aspect-ratio: 16/9; overflow: hidden; clip-path: polygon(0 0, 100% 0, 100% 86%, 0 100%); background: linear-gradient(135deg, #1f4aa040, #f0a03040), #e8eefb; }
    .vignette .picto { position: absolute; inset: 0; display: grid; place-items: center; font-size: 2.5rem; }
    .progres { height: .5rem; margin-top: .75rem; border-radius: 999px; background: #e3e7ef; overflow: hidden; }
    .progres i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--accent-2), var(--accent)); }
    .pastille { display: grid; place-items: center; flex: none; width: 2.25rem; height: 2.25rem; border-radius: 50%; color: #fff; background: linear-gradient(135deg, var(--or), #e07a10); font-weight: 800; }
    .tag { display: inline-block; padding: .125rem .625rem; border-radius: 999px; font: 700 .75rem/1rem 'Source Sans 3', sans-serif; background: #fff1e4; color: #b45309; }

    /* bandeau */
    .bandeau { position: relative; z-index: 10; margin-top: -2.25rem; }
    .bandeau > .wrap > div { position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 1rem; padding: 1rem 1rem 1rem 1.5rem; border-radius: 22px; border: 1px solid var(--bordure); background: var(--surface); box-shadow: 0 10px 30px #132b5e1a; }
    .bandeau > .wrap > div::before { content: ''; position: absolute; inset-block: 0; left: 0; width: .375rem; background: linear-gradient(to bottom, var(--or), #e07a10); }
    .bandeau b { display: block; margin-top: .375rem; font: 800 1.125rem/1.35 'Montserrat', sans-serif; color: var(--texte); }
    .bandeau span.txt { display: block; font-size: 15px; color: var(--discret); }

    /* sections */
    .tete { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 2rem; }
    .tete h2 { margin-top: .625rem; font-size: 1.875rem; color: var(--texte); }
    .grille3 { display: grid; gap: 1.5rem; grid-template-columns: 1fr; }
    .carte { display: flex; flex-direction: column; overflow: hidden; border-radius: 18px; border: 1px solid var(--bordure); background: var(--surface); transition: transform .2s, box-shadow .2s, border-color .2s; }
    .carte:hover { transform: translateY(-4px); border-color: transparent; box-shadow: 0 14px 30px #1b44bc47; }
    .carte .corps { display: flex; flex-direction: column; gap: .625rem; padding: 1rem 18px 18px; }
    .carte h3 { font-size: 17px; color: var(--texte); line-height: 1.35; }
    .carte p { margin: 0; font-size: 15px; color: var(--discret); }
    .papier { background: var(--fond); }
    ol.etapes { margin: 0; padding: 0; list-style: none; display: grid; gap: 1.25rem; align-items: end; grid-template-columns: 1fr; }
    ol.etapes li { padding: 26px; border-radius: 18px; border: 1px solid var(--bordure); background: var(--surface); }
    ol.etapes li.sombre { background: var(--nav); border-color: transparent; color: #fff; }
    ol.etapes .n { font: 800 44px/1 'Montserrat', sans-serif; color: var(--or); }
    ol.etapes h3 { margin: .625rem 0 .5rem; font-size: 1.125rem; color: var(--texte); }
    ol.etapes li.sombre h3 { color: #fff; }
    ol.etapes p { margin: 0; font-size: 15px; color: var(--discret); }
    ol.etapes li.sombre p { color: #c9d2ea; }

    .tarifs { border-radius: 18px; border: 1px solid var(--bordure); background: var(--surface); padding: 1.5rem; box-shadow: 0 10px 30px #132b5e1a; }
    .valeur { font-weight: 700; color: var(--texte); font-variant-numeric: tabular-nums; }
    .hausse { color: var(--attention); font-size: .85rem; }

    .appel { position: relative; overflow: hidden; border-radius: 28px; background: var(--nav); color: #fff; }
    .appel::after { content: ''; position: absolute; inset-block: 0; right: 0; width: 46%; display: none; background: radial-gradient(70% 90% at 70% 40%, #3f6ae080, transparent 70%); }
    .appel .contenu { position: relative; z-index: 1; padding: 2rem; }
    .appel h2 { margin-top: .5rem; font-size: 1.875rem; color: #fff; }
    .appel p { margin: .5rem 0 1.5rem; color: #c9d2ea; }

    @media (min-width: 40rem) {
      .heros h1 { font-size: 3rem; }
      .grille3 { grid-template-columns: repeat(2, 1fr); }
      .bandeau > .wrap > div { flex-direction: row; align-items: center; gap: 1.25rem; padding: 1.25rem 1.5rem 1.25rem 2rem; }
    }
    @media (min-width: 48rem) {
      ol.etapes { grid-template-columns: repeat(3, 1fr); }
      ol.etapes li:nth-child(2) { padding-bottom: 50px; }
      ol.etapes li:nth-child(3) { padding-bottom: 74px; }
      .tete h2, .appel h2 { font-size: 2rem; }
      .appel .contenu { max-width: 58%; padding: 3rem; }
      .appel::after { display: block; }
    }
    @media (min-width: 64rem) {
      .heros { min-height: 100svh; padding: 6rem 0 4rem; }
      .heros h1 { font-size: 52px; }
      .heros .wrap { grid-template-columns: 1.2fr 1fr; }
      .maquette { display: block; }
      .grille3 { grid-template-columns: repeat(3, 1fr); }
    }
    @media (prefers-reduced-motion: reduce) { .carte { transition: none; } }
  `,
  template: `
    <main>
      <section class="heros">
        <div class="wrap">
          <div>
            <span class="eyebrow">Walima</span>
            <h1>
              L'argent de la <span class="souligne"><span>communauté</span></span>,<br />simple et clair.
            </h1>
            <p class="intro">
              Walima aide les familles, les tontines, les associations et les commerçants de Guinée à
              cotiser, épargner et payer par QR, en francs guinéens, au-dessus du mobile money.
            </p>
            <div class="actions">
              <a class="b b-primaire" routerLink="/connexion">Se connecter</a>
              <a class="b b-fantome" [href]="telechargement">Télécharger l'application</a>
            </div>
            <dl class="chiffres">
              <div><dd>GNF</dd><dt>francs guinéens</dt></div>
              <div><dd>QR</dd><dt>paiement sans espèces</dt></div>
            </dl>
          </div>

          <div class="maquette" aria-hidden="true">
            <div class="mq mq-1">
              <div class="vignette"><span class="picto">🤝</span></div>
              <div style="margin-top: .625rem">
                <span class="tag">Tontine</span>
                <h3 style="margin-top: .5rem">Tontine de la famille</h3>
              </div>
            </div>
            <div class="mq mq-2">
              <div class="vignette"><span class="picto">💰</span></div>
              <div style="margin-top: .625rem; display: flex; justify-content: space-between; gap: .75rem">
                <h3>Épargne projet</h3>
                <span class="titre" style="font-size: 1.25rem; color: var(--nav)">64 %</span>
              </div>
              <div class="progres"><i style="width: 64%"></i></div>
              <small>64 % de l'objectif atteint</small>
            </div>
            <div class="mq mq-3">
              <span class="pastille">✓</span>
              <div><b class="titre" style="color: var(--nav)">Paiement reçu</b><br /><small>Payé par QR · en GNF</small></div>
            </div>
          </div>
        </div>
      </section>

      <section class="bandeau" aria-label="Application">
        <div class="wrap">
          <div>
            <div style="flex: 1; min-width: 0">
              <span class="tag">Application mobile</span>
              <b>Walima dans votre poche</b>
              <span class="txt">Cotisez, épargnez et payez depuis votre téléphone.</span>
            </div>
            <a class="b b-contour b-petit" [href]="telechargement">Télécharger</a>
          </div>
        </div>
      </section>

      <section id="services" class="section">
        <div class="wrap">
          <div class="tete">
            <div>
              <span class="eyebrow">Ce que fait Walima</span>
              <h2>Une seule application pour votre communauté</h2>
            </div>
            <a class="b b-contour b-petit" routerLink="/connexion">Se connecter</a>
          </div>
          <div class="grille3">
            <article class="carte">
              <div class="vignette"><span class="picto">🤝</span></div>
              <div class="corps">
                <h3>Tontines et épargne</h3>
                <p>Cotisez ensemble, chaque versement est suivi.</p>
              </div>
            </article>
            <article class="carte">
              <div class="vignette"><span class="picto">🏛️</span></div>
              <div class="corps">
                <h3>Associations</h3>
                <p>Une caisse commune et des comptes que tous peuvent lire.</p>
              </div>
            </article>
            <article class="carte">
              <div class="vignette"><span class="picto">📱</span></div>
              <div class="corps">
                <h3>Paiement QR</h3>
                <p>Payez et encaissez sans espèces.</p>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section id="comment-ca-marche" class="section papier">
        <div class="wrap">
          <div class="tete">
            <div>
              <span class="eyebrow">Parcours</span>
              <h2>Comment ça marche</h2>
            </div>
          </div>
          <ol class="etapes">
            <li>
              <div class="n">01</div>
              <h3>Créez votre compte</h3>
              <p>Avec votre numéro de téléphone, en quelques instants.</p>
            </li>
            <li>
              <div class="n">02</div>
              <h3>Rejoignez ou créez un groupe</h3>
              <p>Tontine, association ou épargne : chacun voit les mêmes comptes.</p>
            </li>
            <li class="sombre">
              <div class="n">03</div>
              <h3>Cotisez et payez par QR</h3>
              <p>Chaque mouvement est enregistré, en francs guinéens.</p>
            </li>
          </ol>
        </div>
      </section>

      <section id="tarifs" class="section" aria-labelledby="titre-tarifs">
        <div class="wrap">
          <div class="tete">
            <div>
              <span class="eyebrow">Transparence</span>
              <h2 id="titre-tarifs">Nos tarifs</h2>
            </div>
          </div>
          <div class="tarifs">
            @if (erreur()) {
              <p class="alerte-erreur" role="alert">{{ erreur() }}</p>
            } @else if (grille() === null) {
              <p>Chargement des tarifs…</p>
            } @else {
              <table class="tableau">
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col" class="num">Tarif</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ligne of grille(); track ligne.cle) {
                    <tr>
                      <td>{{ ligne.libelle }}</td>
                      <td class="num">
                        <span class="valeur">{{ ligne.valeur | number: '1.0-4' }} {{ symbole(ligne.unite) }}</span>
                        @if (ligne.aVenir; as hausse) {
                          <div class="hausse">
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

      <section class="section" style="padding-top: 0">
        <div class="wrap">
          <div class="appel">
            <div class="contenu">
              <span class="eyebrow">Prêt ?</span>
              <h2>Lancez-vous dès aujourd'hui</h2>
              <p>Connectez-vous ou téléchargez l'application pour gérer l'argent de votre communauté.</p>
              <a class="b b-primaire" routerLink="/connexion">Se connecter</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  `,
})
export class VitrinePage implements OnInit {
  private readonly api = inject(TarifsPublicsApi);
  protected readonly grille = signal<LigneGrille[] | null>(null);
  protected readonly erreur = signal<string | null>(null);
  protected readonly telechargement = LIEN_TELECHARGEMENT;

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
