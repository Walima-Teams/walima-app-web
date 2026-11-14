import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { messageDErreur } from '../../../shared/message-erreur';
import { MesuresSuccesApi } from '../data-access/mesures-succes.api';
import { Mesure, MesuresDuMois, MesuresSuccesReponse } from '../data-access/mesures-succes.model';

function enMesures(r: MesuresSuccesReponse): Mesure[] {
  const i = r.invitesAvecDossier;
  const e = r.encaissementsRedepenses;
  return [
    {
      cle: 'invites',
      libelle: 'Invités avec un dossier marchand sous 30 jours',
      detail: `${i.avecDossier} sur ${i.invites} invités`,
      pourcent: i.pourcent,
      cible: i.cible,
      atteinte: i.pourcent !== null && i.pourcent >= i.cible,
      motifIndisponible: "Indisponible : aucune invitation envoyée ce mois-ci.",
    },
    {
      cle: 'redepenses',
      libelle: 'Encaissements des marchands redépensés',
      detail: `${e.depense} GNF dépensés sur ${e.encaisse} GNF encaissés`,
      pourcent: e.pourcent,
      cible: e.cible,
      atteinte: e.pourcent !== null && e.pourcent >= e.cible,
      motifIndisponible: 'Indisponible : aucun encaissement de marchand ce mois-ci.',
    },
  ];
}

/** Couche applicative : état de la page en signaux, erreur lisible. */
@Injectable({ providedIn: 'root' })
export class MesuresSuccesStore {
  private readonly api = inject(MesuresSuccesApi);
  private readonly donnees = signal<MesuresDuMois | null>(null);
  private readonly _erreur = signal<string | null>(null);
  private readonly _occupe = signal(false);

  readonly mesures = computed(() => this.donnees()?.mesures ?? []);
  readonly mois = computed(() => this.donnees()?.mois ?? null);
  readonly calculeLe = computed(() => this.donnees()?.calculeLe ?? null);
  readonly erreur = this._erreur.asReadonly();
  readonly occupe = this._occupe.asReadonly();

  async charger(mois: string): Promise<void> {
    this._occupe.set(true);
    this._erreur.set(null);
    try {
      const r = await firstValueFrom(this.api.lire(mois));
      this.donnees.set({ mois: r.mois, calculeLe: new Date(r.calculeLe), mesures: enMesures(r) });
    } catch (e) {
      this._erreur.set(messageDErreur(e));
    } finally {
      this._occupe.set(false);
    }
  }
}
