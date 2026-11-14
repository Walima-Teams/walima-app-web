import { HttpErrorResponse } from '@angular/common/http';

/** Motif renvoyé par le serveur tel quel ; message neutre si le serveur n'en donne pas. */
export function messageDErreur(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    const m = e.error?.message;
    if (Array.isArray(m)) return m.join(' ');
    if (typeof m === 'string') return m;
  }
  return 'Une erreur est survenue. Réessaie dans un instant.';
}
