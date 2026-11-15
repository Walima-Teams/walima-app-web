import { Component, effect, input, signal } from '@angular/core';
import { Question } from './vitrine-faq-data';

// Liste de questions dépliables, une seule ouverte à la fois. Couleurs réglables par le parent :
// --acc-fond, --acc-texte, --acc-bordure (variables CSS héritées).
@Component({
  selector: 'app-vitrine-accordeon',
  styles: `
    :host { display: block; }
    .item { margin-bottom: .75rem; background: var(--acc-fond, #fff); color: var(--acc-texte, var(--nuit)); border: 1px solid var(--acc-bordure, #e3e8f3); border-radius: .75rem; overflow: hidden; }
    .titre { display: flex; align-items: center; justify-content: space-between; gap: 1rem; width: 100%; padding: 1rem 1.15rem; font: inherit; font-size: .9375rem; font-weight: 600; text-align: left; color: inherit; background: none; border: 0; cursor: pointer; }
    .plus { position: relative; flex: none; width: 1.5rem; height: 1.5rem; border-radius: 50%; background: rgb(128 140 180 / .2); }
    .plus::before, .plus::after { content: ''; position: absolute; left: 50%; top: 50%; width: .7rem; height: 2px; background: currentColor; transform: translate(-50%, -50%); transition: transform .3s ease; }
    .plus::after { transform: translate(-50%, -50%) rotate(90deg); }
    .reponse { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .35s ease; }
    .reponse > div { overflow: hidden; }
    .reponse p { margin: 0; padding: 0 1.15rem 1.1rem; font-size: .875rem; line-height: 1.7; opacity: .85; }
    .ouvert { border-color: var(--bleu); box-shadow: 0 10px 26px rgb(27 68 188 / .18); }
    .ouvert .reponse { grid-template-rows: 1fr; }
    .ouvert .plus { background: var(--bleu); color: #fff; }
    .ouvert .plus::after { transform: translate(-50%, -50%) rotate(0deg); }
    @media (prefers-reduced-motion: no-preference) {
      .item { transition: border-color .25s ease, box-shadow .25s ease, transform .25s ease; }
      .item:hover { transform: translateY(-2px); border-color: var(--bleu); }
    }
  `,
  template: `
    @for (item of questions(); track item.q; let i = $index) {
      <div class="item" [class.ouvert]="ouvert() === i">
        <button type="button" class="titre" [attr.aria-expanded]="ouvert() === i" (click)="basculer(i)">
          <span>{{ item.q }}</span>
          <span class="plus" aria-hidden="true"></span>
        </button>
        <div class="reponse" [attr.aria-hidden]="ouvert() !== i">
          <div><p>{{ item.r }}</p></div>
        </div>
      </div>
    }
  `,
})
export class VitrineAccordeon {
  readonly questions = input.required<Question[]>();
  protected readonly ouvert = signal<number | null>(null);

  constructor() {
    effect(() => {
      this.questions();
      this.ouvert.set(null);
    });
  }

  protected basculer(i: number): void {
    this.ouvert.update((o) => (o === i ? null : i));
  }
}
