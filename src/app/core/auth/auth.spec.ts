import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { describe, expect, it, beforeEach } from 'vitest';
import { authInterceptor } from './auth.interceptor';
import { adminGuard, utilisateurGuard } from './auth.guard';
import { API, AuthService } from './auth.service';

describe('authentification', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  it('jeton expiré : renouvelé puis appel rejoué, sans retour à la connexion', async () => {
    sessionStorage.setItem('walima_acces', 'vieux');
    sessionStorage.setItem('walima_renouvellement', 'r1');
    const rep = new Promise((ok) => http.get(`${API}/admin/x`).subscribe(ok));

    ctrl.expectOne(`${API}/admin/x`).flush({}, { status: 401, statusText: 'x' });
    await Promise.resolve();
    const ref = ctrl.expectOne(`${API}/auth/refresh`);
    expect(ref.request.body).toEqual({ refreshToken: 'r1' });
    ref.flush({ data: { accessToken: 'neuf', refreshToken: 'r2' } });
    await new Promise((r) => setTimeout(r));
    const rejoue = ctrl.expectOne(`${API}/admin/x`);
    expect(rejoue.request.headers.get('Authorization')).toBe('Bearer neuf');
    rejoue.flush({ ok: 1 });
    await rep;
    expect(sessionStorage.getItem('walima_acces')).toBe('neuf');
  });

  it('garde admin : compte ordinaire envoyé vers son espace', async () => {
    sessionStorage.setItem('walima_acces', 't');
    const garde = TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));
    await new Promise((r) => setTimeout(r));
    ctrl.expectOne(`${API}/auth/me`).flush({ data: { userId: '1', role: 'user' } });
    const res = await garde;
    expect(TestBed.inject(Router).serializeUrl(res as never)).toBe('/espace');
  });

  it('garde utilisateur : compte ordinaire passe', async () => {
    sessionStorage.setItem('walima_acces', 't');
    const garde = TestBed.runInInjectionContext(() => utilisateurGuard({} as never, {} as never));
    await new Promise((r) => setTimeout(r));
    ctrl.expectOne(`${API}/auth/me`).flush({ data: { userId: '1', role: 'user' } });
    expect(await garde).toBe(true);
  });

  it('garde utilisateur : sans session, envoyé vers la connexion', async () => {
    const res = await TestBed.runInInjectionContext(() =>
      utilisateurGuard({} as never, {} as never),
    );
    expect(TestBed.inject(Router).serializeUrl(res as never)).toBe('/connexion');
  });

  it('garde : SUPER_ADMIN passe', async () => {
    sessionStorage.setItem('walima_acces', 't');
    const garde = TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));
    await new Promise((r) => setTimeout(r));
    ctrl.expectOne(`${API}/auth/me`).flush({ data: { userId: '1', role: 'super_admin' } });
    expect(await garde).toBe(true);
    expect(TestBed.inject(AuthService).estAdmin()).toBe(true);
  });

  it('garde : sans session, envoyé vers la connexion', async () => {
    const res = await TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));
    expect(TestBed.inject(Router).serializeUrl(res as never)).toBe('/connexion');
  });
});
