import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { authInterceptor } from '../../../core/auth/auth.interceptor';
import { API } from '../../../core/auth/auth.service';
import { marchandGuard } from './marchand.guard';

describe('garde marchand', () => {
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
    ctrl = TestBed.inject(HttpTestingController);
  });

  /** Lance la garde avec une session, répond à /auth/me puis à /merchants/profile. */
  async function lancer(profil: { status: number; body?: unknown }): Promise<unknown> {
    sessionStorage.setItem('walima_acces', 't');
    const garde = TestBed.runInInjectionContext(() => marchandGuard({} as never, {} as never));
    await new Promise((r) => setTimeout(r));
    ctrl.expectOne(`${API}/auth/me`).flush({ data: { userId: '1', role: 'user' } });
    await new Promise((r) => setTimeout(r));
    ctrl
      .expectOne(`${API}/merchants/profile`)
      .flush(profil.body ?? {}, { status: profil.status, statusText: 'x' });
    return garde;
  }

  const url = (res: unknown) => TestBed.inject(Router).serializeUrl(res as never);

  it('commerce actif : passe', async () => {
    expect(await lancer({ status: 200, body: { data: { id: 'm1', status: 'active' } } })).toBe(true);
  });

  it('commerce suspendu : envoyé vers la page « devenir marchand »', async () => {
    const res = await lancer({ status: 200, body: { data: { id: 'm1', status: 'suspended' } } });
    expect(url(res)).toBe('/espace/devenir-marchand');
  });

  it('commerce en revue : refusé aussi', async () => {
    const res = await lancer({ status: 200, body: { data: { id: 'm1', status: 'en_revue' } } });
    expect(url(res)).toBe('/espace/devenir-marchand');
  });

  it('pas de commerce (404) : envoyé vers la page « devenir marchand »', async () => {
    expect(url(await lancer({ status: 404 }))).toBe('/espace/devenir-marchand');
  });

  it('sans session : envoyé vers la connexion', async () => {
    const res = await TestBed.runInInjectionContext(() => marchandGuard({} as never, {} as never));
    expect(url(res)).toBe('/connexion');
  });
});
