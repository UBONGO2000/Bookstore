import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthenticatedUser, SigninRequest, SignupRequest } from '../../shared/models/auth';
import { Authentication } from './authentication';

const user: AuthenticatedUser = {
  id: 'user-1',
  email: 'reader@example.com',
  firstName: 'Jane',
  lastName: 'Doe',
  createdAt: '2026-12-22T00:00:00.000Z',
};

const signinData: SigninRequest = {
  email: 'reader@example.com',
  password: 'Password1',
};

const signupData: SignupRequest = {
  email: 'reader@example.com',
  password: 'Password1',
  firstName: 'Jane',
  lastName: 'Doe',
};

describe('Authentication', () => {
  let service: Authentication;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Authentication);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should sign up and store the authenticated user', async () => {
    const promise = service.signup(signupData);
    const request = http.expectOne('/api/auth/signup');

    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual(signupData);
    expect(service.loading()).toBe(true);

    request.flush({ user }, { status: 201, statusText: 'Created' });
    await expect(promise).resolves.toEqual(user);
    expect(service.user()).toEqual(user);
    expect(service.loading()).toBe(false);
  });

  it('should sign in and store the authenticated user', async () => {
    const promise = service.signin(signinData);
    const request = http.expectOne('/api/auth/signin');

    expect(request.request.method).toBe('POST');
    request.flush({ user });
    await expect(promise).resolves.toEqual(user);
    expect(service.user()).toEqual(user);
  });

  it('should expose an API error on failed sign in', async () => {
    const promise = service.signin(signinData);
    const request = http.expectOne('/api/auth/signin');

    request.flush(
      { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } },
      { status: 401, statusText: 'Unauthorized' },
    );

    await expect(promise).rejects.toBeTruthy();
    expect(service.error()).toBe('Invalid email or password.');
    expect(service.user()).toBeNull();
    expect(service.loading()).toBe(false);
  });

  it('should restore the session from /me', async () => {
    const promise = service.restoreSession();
    const request = http.expectOne('/api/auth/me');

    expect(request.request.method).toBe('GET');
    request.flush({ user });
    await promise;

    expect(service.user()).toEqual(user);
  });

  it('should ignore a missing session on restore', async () => {
    const promise = service.restoreSession();
    const request = http.expectOne('/api/auth/me');

    request.flush(
      { error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } },
      { status: 401, statusText: 'Unauthorized' },
    );
    await promise;

    expect(service.user()).toBeNull();
    expect(service.error()).toBeNull();
  });

  it('should sign out and clear the user', async () => {
    const promise = service.signout();
    const request = http.expectOne('/api/auth/signout');

    expect(request.request.method).toBe('POST');
    request.flush({ ok: true });
    await promise;

    expect(service.user()).toBeNull();
  });
});
