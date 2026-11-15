const UNITES = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze',
  'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
];
const DIZAINES = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

/** 0 à 99. */
function sousCent(n: number, final: boolean): string {
  if (n < 20) return UNITES[n];
  if (n >= 80 && n < 100) {
    const reste = n - 80;
    return reste === 0 ? (final ? 'quatre-vingts' : 'quatre-vingt') : `quatre-vingt-${UNITES[reste]}`;
  }
  const dizaine = n >= 70 ? 6 : Math.floor(n / 10);
  const reste = n - dizaine * 10;
  const base = DIZAINES[dizaine];
  if (reste === 0) return base;
  if (reste === 1 && dizaine < 7) return `${base} et un`;
  if (reste === 11 && dizaine === 6) return `${base} et onze`;
  return `${base}-${UNITES[reste]}`;
}

/** 0 à 999 ; `final` : « cents » prend son s seulement s'il termine le nombre. */
function sousMille(n: number, final: boolean): string {
  const c = Math.floor(n / 100);
  const reste = n % 100;
  let texte = '';
  if (c > 0) {
    texte = c === 1 ? 'cent' : `${UNITES[c]} cent`;
    if (c > 1 && reste === 0 && final) texte += 's';
  }
  if (reste > 0) texte += (texte ? ' ' : '') + sousCent(reste, final);
  return texte;
}

/** Montant entier en lettres (français de France), ex. 25000 → « vingt-cinq mille ». */
export function enLettres(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999_999) return '';
  if (n === 0) return 'zéro';
  const milliards = Math.floor(n / 1_000_000_000);
  const millions = Math.floor((n % 1_000_000_000) / 1_000_000);
  const milliers = Math.floor((n % 1_000_000) / 1000);
  const reste = n % 1000;
  const parts: string[] = [];
  if (milliards) parts.push(`${sousMille(milliards, true)} milliard${milliards > 1 ? 's' : ''}`);
  if (millions) parts.push(`${sousMille(millions, true)} million${millions > 1 ? 's' : ''}`);
  if (milliers) parts.push(milliers === 1 ? 'mille' : `${sousMille(milliers, false)} mille`);
  if (reste) parts.push(sousMille(reste, true));
  return parts.join(' ');
}

/** « 25000 GNF » → « vingt-cinq mille francs guinéens ». */
export function montantEnLettres(n: number): string {
  const t = enLettres(n);
  return t ? `${t} franc${n > 1 ? 's' : ''} guinéen${n > 1 ? 's' : ''}` : '';
}
