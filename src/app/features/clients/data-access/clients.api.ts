import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { API, Enveloppe } from '../../../core/auth/auth.service';

/** `telephone` : entier s'il a été donné pour une commande en ligne, sinon masqué par le serveur. */
export interface Client {
  nom: string;
  telephone: string;
  nombre: number;
  total: number;
  dernierAchat: string;
}

/** `nombre` compte tous les clients trouvés, pas seulement la page. */
export interface PageClients {
  clients: Client[];
  nombre: number;
  page: number;
  limit: number;
}

/** Seul endroit qui connaît la route `merchants/clients` (35.9). */
@Injectable({ providedIn: 'root' })
export class ClientsApi {
  private readonly http = inject(HttpClient);

  lire(q: string, page: number): Observable<PageClients> {
    let params = new HttpParams().set('page', page);
    if (q) params = params.set('q', q);
    return this.http
      .get<Enveloppe<PageClients>>(`${API}/merchants/clients`, { params })
      .pipe(map((r) => r.data));
  }
}
