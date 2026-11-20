/**
 * 35.3 (US-36) : le bouton « Partager » d'un produit ou d'une boutique.
 * Une image (photo, nom, prix en GNF) est dessinée dans un canvas, puis :
 * téléphone = menu de partage du système (image + lien) ; ordinateur = image
 * téléchargée et lien copié. Couleurs lues dans la charte (`--wl-*`).
 */

export interface ContenuPartage {
  /** Adresse de la photo ; illisible ou absente : l'image se fait sans. */
  photo: string | null;
  titre: string;
  /** « 120 000 GNF », « À partir de 90 000 GNF », ou le lieu d'une boutique. */
  ligne: string;
  lien: string;
}

export type IssuePartage = 'partage' | 'telecharge' | 'annule';

const LARGEUR = 1080;
const HAUTEUR = 1350;
const BANDE = HAUTEUR - LARGEUR;

/** Montant en chiffres groupés par espaces simples (pas d'espace fine dans l'image). */
export function gnf(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ')} GNF`;
}

/** Nom de fichier lisible : « walima-robe-wax.png ». */
export function nomDeFichier(titre: string): string {
  const base = titre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `walima-${base || 'partage'}.png`;
}

/** Coupe un texte en au plus `max` lignes de largeur `largeur` ; la dernière finit par « … » si besoin. */
export function couper(mesurer: (t: string) => number, texte: string, largeur: number, max: number): string[] {
  const lignes: string[] = [];
  let courante = '';
  for (const mot of texte.split(/\s+/).filter(Boolean)) {
    const essai = courante ? `${courante} ${mot}` : mot;
    if (mesurer(essai) <= largeur || !courante) courante = essai;
    else {
      lignes.push(courante);
      courante = mot;
    }
  }
  if (courante) lignes.push(courante);
  if (lignes.length <= max) return lignes;
  let derniere = lignes[max - 1];
  while (derniere.length > 1 && mesurer(`${derniere}…`) > largeur) derniere = derniere.slice(0, -1);
  return [...lignes.slice(0, max - 1), `${derniere.trimEnd()}…`];
}

/**
 * La photo, relue en CORS hors cache : la fiche l'a déjà chargée par un `<img>`
 * sans CORS, et S3 ne renvoie l'en-tête CORS qu'aux requêtes qui portent une
 * origine ; Chrome resservirait cette copie et refuserait l'image (vu sur le
 * vrai seau, 35.3). Une image illisible = partage sans photo.
 */
async function charger(src: string): Promise<ImageBitmap | null> {
  try {
    const r = await fetch(src, { mode: 'cors', cache: 'no-store' });
    return r.ok ? await createImageBitmap(await r.blob()) : null;
  } catch {
    return null;
  }
}

function jeton(nom: string, secours: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || secours;
}

/** L'image de partage, en PNG 1080 × 1350 (format portrait des statuts et des groupes). */
export async function imageDePartage(c: ContenuPartage): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = LARGEUR;
  canvas.height = HAUTEUR;
  const g = canvas.getContext('2d')!;
  const nuit = jeton('--wl-nuit', '#16306b');
  const or = jeton('--wl-or', '#f0a030');
  const police = getComputedStyle(document.body).fontFamily || 'sans-serif';
  await document.fonts?.ready;

  g.fillStyle = '#fff';
  g.fillRect(0, 0, LARGEUR, LARGEUR);
  const photo = c.photo ? await charger(c.photo) : null;
  if (photo) {
    // Toute la photo visible (comme sur la fiche), centrée, avec une marge.
    const marge = 48;
    const k = Math.min((LARGEUR - 2 * marge) / photo.width, (LARGEUR - 2 * marge) / photo.height);
    const l = photo.width * k;
    const h = photo.height * k;
    g.drawImage(photo, (LARGEUR - l) / 2, (LARGEUR - h) / 2, l, h);
    photo.close();
  } else {
    g.fillStyle = nuit;
    g.font = `700 96px ${police}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('WALIMA', LARGEUR / 2, LARGEUR / 2);
  }

  g.fillStyle = nuit;
  g.fillRect(0, LARGEUR, LARGEUR, BANDE);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#fff';
  g.font = `700 52px ${police}`;
  const titre = couper((t) => g.measureText(t).width, c.titre, LARGEUR - 120, 2);
  titre.forEach((t, i) => g.fillText(t, 60, LARGEUR + 90 + i * 62));
  g.fillStyle = or;
  g.font = `700 60px ${police}`;
  g.fillText(couper((t) => g.measureText(t).width, c.ligne, LARGEUR - 120, 1)[0] ?? '', 60, HAUTEUR - 50);
  g.fillStyle = 'rgb(255 255 255 / .7)';
  g.font = `600 30px ${police}`;
  g.textAlign = 'right';
  g.fillText('walima', LARGEUR - 60, LARGEUR + 50);

  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error('image'))), 'image/png'));
}

/** Téléphone (écran tactile) qui sait partager un fichier : menu du système ; sinon téléchargement + lien copié. */
export async function partager(c: ContenuPartage): Promise<IssuePartage> {
  const image = await imageDePartage(c);
  const fichier = new File([image], nomDeFichier(c.titre), { type: 'image/png' });
  const donnees = { files: [fichier], title: c.titre, text: `${c.titre} : ${c.lien}` };
  const telephone = matchMedia('(pointer: coarse)').matches;
  if (telephone && navigator.canShare?.(donnees)) {
    try {
      await navigator.share(donnees);
      return 'partage';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'annule';
      // Partage refusé par le système : on retombe sur le téléchargement.
    }
  }
  const url = URL.createObjectURL(image);
  const a = document.createElement('a');
  a.href = url;
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  await navigator.clipboard.writeText(c.lien);
  return 'telecharge';
}
