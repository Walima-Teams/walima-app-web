import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { API, AuthService } from './auth.service';

describe('inscription et code secret oublié', () => {
  let auth: AuthService;
  let ctrl: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    ctrl = TestBed.inject(HttpTestingController);
  });

  it('le code SMS d\'inscription est demandé pour le numéro saisi, false si le serveur ne l\'exige pas', async () => {
    const r = auth.demanderCodeInscription('+224622123456');
    const req = ctrl.expectOne(`${API}/auth/register/otp`);
    expect(req.request.body).toEqual({ phoneNumber: '+224622123456' });
    req.flush({ data: { required: false } });
    expect(await r).toBe(false);
  });

  it('inscription : envoie les données, garde les jetons et lit le profil', async () => {
    const r = auth.inscrire({
      firstName: 'Awa', lastName: 'Diallo', phoneNumber: '+224622123456',
      password: '1234', confirmPassword: '1234', otpCode: '123456',
    });
    const req = ctrl.expectOne(`${API}/auth/register`);
    expect(req.request.body.otpCode).toBe('123456');
    req.flush({ data: { accessToken: 'a', refreshToken: 'r' } });
    await new Promise((x) => setTimeout(x));
    ctrl.expectOne(`${API}/auth/me`).flush({ data: { userId: 'u', email: '', firstName: 'Awa', lastName: 'Diallo', role: 'user' } });
    await r;
    expect(sessionStorage.getItem('walima_acces')).toBe('a');
    expect(auth.user()?.firstName).toBe('Awa');
  });

  it('code secret oublié : le jeton de réinitialisation revient avec le moyen d\'envoi, puis le nouveau code part avec le code reçu', async () => {
    const d = auth.demanderReinitialisation('awa@exemple.com');
    ctrl.expectOne(`${API}/auth/forgot-password`).flush({ data: { resetToken: 'jeton', deliveryMethod: 'email' } });
    expect(await d).toEqual({ resetToken: 'jeton', deliveryMethod: 'email' });

    const r = auth.reinitialiser('jeton', '654321', '4321');
    const req = ctrl.expectOne(`${API}/auth/reset-password`);
    expect(req.request.body).toEqual({ resetToken: 'jeton', code: '654321', newPassword: '4321' });
    req.flush({ data: {} });
    await r;
  });
});
