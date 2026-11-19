import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { MesuresOrganisationApi } from '../data-access/mesures-organisation.api';
import { MesuresOrganisationReponse, OrganisationResume } from '../data-access/mesures-organisation.model';

/** Couche applicative : organisations de l'utilisateur et mesures de celle qu'il choisit. */
@Injectable({ providedIn: 'root' })
export class MesuresOrganisationStore {
  private readonly api = inject(MesuresOrganisationApi);
  private readonly _organisations = signal<OrganisationResume[]>([]);
  private readonly _mesures = signal<MesuresOrganisationReponse | null>(null);
  private readonly _erreur = signal<string | null>(null, { equal: () => false }); // chaque retour redevient un toast

  readonly organisations = this._organisations.asReadonly();
  readonly mesures = this._mesures.asReadonly();
  readonly erreur = this._erreur.asReadonly();
  readonly calculeLe = computed(() => {
    const m = this._mesures();
    return m ? new Date(m.calculeLe) : null;
  });

  async chargerOrganisations(): Promise<void> {
    this._erreur.set(null);
    try {
      this._organisations.set(await firstValueFrom(this.api.mesOrganisations()));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }

  /** Un refus (403 : pas du bureau de cette organisation) s'affiche tel que le serveur le dit. */
  async charger(orgId: string, mois: string): Promise<void> {
    this._erreur.set(null);
    this._mesures.set(null);
    try {
      this._mesures.set(await firstValueFrom(this.api.lire(orgId, mois)));
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    }
  }
}
