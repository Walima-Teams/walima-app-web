import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

// shortcut: URL du back de production codée ici (le web n'a pas d'environnement
// de test), à passer en configuration si un back de test apparaît.
export const API = 'https://walima-back.onrender.com';

export interface Utilisateur {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface Enveloppe<T> {
  statusCode: number;
  message: string;
  data: T;
}

interface Jetons {
  accessToken: string;
  refreshToken: string;
}

export type ResultatConnexion = 'ok' | 'code';

export interface DonneesInscription {
  firstName: string;
  lastName: string;
  phoneNumber: string; // format +224XXXXXXXXX
  email?: string;
  password: string; // code secret à 4 chiffres
  confirmPassword: string;
  otpCode?: string; // code SMS à 6 chiffres, quand le serveur l'exige
}

const CLE_ACCES = 'walima_acces';
const CLE_RENOUVELLEMENT = 'walima_renouvellement';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _user = signal<Utilisateur | null>(null);
  private sessionCode: string | null = null;
  private renouvellement: Promise<string> | null = null;

  readonly user = this._user.asReadonly();
  readonly estAdmin = computed(() => this._user()?.role === 'super_admin');
  /** Agent de vérification, ou super admin. */
  readonly estAgent = computed(() => this.estAdmin() || this._user()?.role === 'kyc_agent');

  get accessToken(): string | null {
    return sessionStorage.getItem(CLE_ACCES);
  }

  private get refreshToken(): string | null {
    return sessionStorage.getItem(CLE_RENOUVELLEMENT);
  }

  private garder(j: Jetons): void {
    sessionStorage.setItem(CLE_ACCES, j.accessToken);
    sessionStorage.setItem(CLE_RENOUVELLEMENT, j.refreshToken);
  }

  /** Étape 1 : « code » si le serveur demande le code à 6 chiffres. */
  async connecter(emailOrPhone: string, password: string): Promise<ResultatConnexion> {
    const r = await firstValueFrom(
      this.http.post<Enveloppe<Jetons & { requires2FA?: boolean; otpSessionToken?: string }>>(
        `${API}/auth/login`,
        { emailOrPhone, password },
      ),
    );
    if (r.data.requires2FA && r.data.otpSessionToken) {
      this.sessionCode = r.data.otpSessionToken;
      return 'code';
    }
    this.garder(r.data);
    await this.chargerMoi();
    return 'ok';
  }

  /** Étape 2, si le serveur a demandé un code. */
  async verifierCode(code: string): Promise<void> {
    const r = await firstValueFrom(
      this.http.post<Enveloppe<Jetons>>(`${API}/auth/verify-otp`, {
        code,
        sessionToken: this.sessionCode,
      }),
    );
    this.sessionCode = null;
    this.garder(r.data);
    await this.chargerMoi();
  }

  /** Envoie le code SMS qui prouve le numéro ; false si le serveur ne l'exige pas. */
  async demanderCodeInscription(phoneNumber: string): Promise<boolean> {
    const r = await firstValueFrom(
      this.http.post<Enveloppe<{ required: boolean }>>(`${API}/auth/register/otp`, { phoneNumber }),
    );
    return r.data?.required === true;
  }

  /** Crée le compte puis ouvre la session. */
  async inscrire(donnees: DonneesInscription): Promise<void> {
    const r = await firstValueFrom(this.http.post<Enveloppe<Jetons>>(`${API}/auth/register`, donnees));
    this.garder(r.data);
    await this.chargerMoi();
  }

  /** Étape 1 de « code secret oublié » : le serveur envoie un code par SMS ou par e-mail. */
  async demanderReinitialisation(emailOrPhone: string): Promise<{ resetToken: string; deliveryMethod: 'email' | 'sms' }> {
    const r = await firstValueFrom(
      this.http.post<Enveloppe<{ resetToken: string; deliveryMethod: 'email' | 'sms' }>>(
        `${API}/auth/forgot-password`,
        { emailOrPhone },
      ),
    );
    return r.data;
  }

  /** Étape 2 : le code reçu et le nouveau code secret. */
  async reinitialiser(resetToken: string, code: string, newPassword: string): Promise<void> {
    await firstValueFrom(
      this.http.post<Enveloppe<unknown>>(`${API}/auth/reset-password`, { resetToken, code, newPassword }),
    );
  }
  /** Relit le profil ; sans jeton valide, la session est fermée. */
  async chargerMoi(): Promise<Utilisateur | null> {
    if (!this.accessToken) return null;
    try {
      const r = await firstValueFrom(this.http.get<Enveloppe<Utilisateur>>(`${API}/auth/me`));
      this._user.set(r.data);
      return r.data;
    } catch {
      this.deconnecter();
      return null;
    }
  }

  /** Un seul renouvellement à la fois, même si plusieurs appels expirent ensemble. */
  renouveler(): Promise<string> {
    this.renouvellement ??= this.faireRenouveler().finally(() => (this.renouvellement = null));
    return this.renouvellement;
  }

  private async faireRenouveler(): Promise<string> {
    const refreshToken = this.refreshToken;
    if (!refreshToken) throw new Error('pas de jeton de renouvellement');
    try {
      const r = await firstValueFrom(
        this.http.post<Enveloppe<Jetons>>(`${API}/auth/refresh`, { refreshToken }),
      );
      this.garder(r.data);
      return r.data.accessToken;
    } catch (e) {
      this.deconnecter();
      throw e;
    }
  }

  deconnecter(): void {
    sessionStorage.removeItem(CLE_ACCES);
    sessionStorage.removeItem(CLE_RENOUVELLEMENT);
    this._user.set(null);
  }
}
