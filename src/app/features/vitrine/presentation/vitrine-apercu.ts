import { Component } from '@angular/core';

// Sections de l'accueil tirées du gabarit Moocare (image 16) : liste « tout sur Walima »,
// points forts. Fond clair, palette du logo Walima.
@Component({
  selector: 'app-vitrine-apercu',
  styles: `
    :host { display: block; position: relative; overflow: hidden; color: var(--nuit); background: radial-gradient(45% 20% at 12% 6%, rgb(240 160 48 / .12), transparent 70%), radial-gradient(50% 22% at 95% 10%, rgb(27 68 188 / .12), transparent 70%), linear-gradient(#fff, #f4f6fb 70%); }
    h2, h3, p { margin: 0; color: inherit; }


    /* Liste */
    .liste { padding: 5rem 0 4rem; }
    .liste h2, .points h2 { text-align: center; font-size: clamp(1.7rem, 3.4vw, 2.2rem); font-weight: 700; }
    .coches { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.4rem 2rem; margin-top: 2.5rem; font-size: .9375rem; }
    .coches div { display: flex; align-items: center; gap: .85rem; }
    .coches .c { display: grid; place-items: center; flex: none; width: 1.55rem; height: 1.55rem; color: #fff; background: var(--bleu); border-radius: 50%; }

    /* Points forts */
    .points { position: relative; padding: 3rem 0 6.5rem; }
    .points::before { content: ''; position: absolute; left: -15%; right: -15%; bottom: -30%; height: 64%; border-radius: 50% 50% 0 0 / 100% 100% 0 0; background: linear-gradient(#4f7bff, #9db6ff); }
    .points .v-wrap { position: relative; }
    .cartes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.4rem; margin-top: 2.5rem; }
    .carte-p { display: grid; justify-items: center; gap: 1rem; padding: 2rem 1.25rem; text-align: center; font-size: .9375rem; font-weight: 600; background: #fff; border-radius: 1.25rem; box-shadow: 0 10px 30px rgb(22 48 107 / .14); }
    .carte-p .icone { display: grid; place-items: center; width: 3.6rem; height: 3.6rem; color: #fff; background: linear-gradient(135deg, #4f7bff, var(--bleu)); border-radius: 1rem; font-weight: 800; }
    .carte-p .icone.or { color: var(--nuit); background: var(--or); }

    @media (prefers-reduced-motion: no-preference) {
      .coches .c { transition: transform .3s ease, background-color .3s ease; }
      .coches div:hover .c { transform: scale(1.3) rotate(10deg); background: var(--or); }
      .coches div { transition: transform .25s ease; }
      .coches div:hover { transform: translateX(6px); }
      .carte-p { transition: transform .3s ease, box-shadow .3s ease; }
      .carte-p:hover { transform: translateY(-8px); box-shadow: 0 18px 40px rgb(22 48 107 / .25); }
      .carte-p .icone { transition: transform .35s ease; }
      .carte-p:hover .icone { transform: rotate(-8deg) scale(1.12); }
    }
    @keyframes flotte { from { transform: translateY(0); } to { transform: translateY(-.8rem); } }
    @media (max-width: 62rem) {
      .coches, .cartes { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 40rem) {
      .coches, .cartes { grid-template-columns: 1fr; }
    }
  `,
  template: `
    <section class="liste">
      <div class="v-wrap">
        <h2 class="v-anim">Tout sur Walima</h2>
        <div class="coches">
          @for (e of elements; track e) {
            <div class="v-anim-g">
              <span class="c" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
              {{ e }}
            </div>
          }
        </div>
      </div>
    </section>

    <section class="points">
      <div class="v-wrap">
        <h2 class="v-anim">Points forts</h2>
        <div class="cartes">
          @for (p of points; track p.titre) {
            <div class="carte-p v-anim-t">
              <span class="icone" [class.or]="p.or" aria-hidden="true">
                @switch (p.svg) {
                  @case ('contraste') { <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" /></svg> }
                  @case ('bouclier') { <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" /><path d="m9 12 2 2 4-4" /></svg> }
                  @default { {{ p.signe }} }
                }
              </span>
              {{ p.titre }}
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class VitrineApercu {
  protected readonly elements = [
    'Tontines',
    'Épargne projet',
    'Associations et ONG',
    'Enveloppes budgétaires',
    'Paiement QR',
    'Mode marchand',
    'Catalogue du marchand',
    'Suivi de chaque versement',
    'Comptes lisibles par tous',
  ];
  protected readonly points = [
    { signe: 'Aa', svg: '', titre: 'Montants en chiffres et en lettres', or: false },
    { signe: '', svg: 'contraste', titre: 'Mode clair et mode sombre', or: false },
    { signe: '', svg: 'bouclier', titre: 'Un séquestre pour chaque groupe', or: false },
    { signe: 'PIN', svg: '', titre: 'PIN et code SMS au-delà de 1 000 000 GNF', or: true },
    { signe: '3', svg: '', titre: 'Vérification d\'identité en trois niveaux', or: true },
    { signe: 'GNF', svg: '', titre: 'Tout en francs guinéens', or: true },
  ];
}
