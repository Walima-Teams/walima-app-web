// Numéro guinéen : indicatif +224 fixe, 9 chiffres nationaux. Une seule règle pour la connexion,
// l'inscription et le code secret oublié (même règle que l'app : indicatif affiché, non saisi).

export const INDICATIF = '+224';
export const ERREUR_TELEPHONE = "Ce numéro n'est pas un mobile guinéen valide : 9 chiffres après +224 (ex. 622 11 22 33).";

// Mobiles guinéens selon libphonenumber, la règle du serveur (@IsPhoneNumber('GN')) : 60 à 63, 65 et 66.
// 640… a 9 chiffres mais n'est attribué à personne. Même règle dans l'app (numero_guineen.dart).
const MOBILE_GUINEEN = /^6[0-356]\d{7}$/;

// Une saisie faite seulement de chiffres et de signes de numéro est un téléphone ; sinon c'est un e-mail.
export function estSaisieTelephone(saisie: string): boolean {
  return /^[\d\s+().-]*$/.test(saisie);
}

// Chiffres nationaux tirés d'une saisie, indicatif retiré s'il a été tapé ou collé (+224…, 00224…).
export function chiffresNationaux(saisie: string): string {
  const chiffres = saisie.replace(/\D/g, '');
  if (chiffres.startsWith('00224')) return chiffres.slice(5);
  if (chiffres.startsWith('224') && (chiffres.length > 9 || saisie.trim().startsWith('+'))) return chiffres.slice(3);
  return chiffres;
}

// Groupement affiché pendant la frappe : 6XX XX XX XX.
export function grouperTelephone(chiffres: string): string {
  return [chiffres.slice(0, 3), ...(chiffres.slice(3).match(/\d{1,2}/g) ?? [])].filter(Boolean).join(' ');
}

// Format envoyé au serveur : +224 suivi de 9 chiffres, ou null si ce n'est pas un mobile guinéen.
export function normaliserTelephone(saisie: string): string | null {
  const chiffres = chiffresNationaux(saisie);
  return MOBILE_GUINEEN.test(chiffres) ? INDICATIF + chiffres : null;
}

// Identifiant de connexion (ou de code oublié) : l'e-mail tel quel, sinon le téléphone normalisé.
export function identifiantNormalise(saisie: string): string | null {
  const s = saisie.trim();
  return estSaisieTelephone(s) ? normaliserTelephone(s) : s;
}
