import { HttpClient } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { AuthenticatedUser, SigninRequest, SignupRequest } from '../../shared/models/auth';
import { API_BASE_URL } from '../config/api.config';
import { getApiErrorMessage } from './api-error';

const AUTH_URL = `${API_BASE_URL}/auth`;

@Service()
export class Authentication {
  private readonly http = inject(HttpClient);
  private readonly userState = signal<AuthenticatedUser | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly user = this.userState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  readonly error = this.errorState.asReadonly();

  signup(data: SignupRequest): Promise<AuthenticatedUser> {
    return this.execute(
      this.http.post<{ user: AuthenticatedUser }>(`${AUTH_URL}/signup`, data, {
        withCredentials: true,
      }),
      'Unable to create the account.',
    );
  }

  signin(data: SigninRequest): Promise<AuthenticatedUser> {
    return this.execute(
      this.http.post<{ user: AuthenticatedUser }>(`${AUTH_URL}/signin`, data, {
        withCredentials: true,
      }),
      'Unable to sign in.',
    );
  }

  async signout(): Promise<void> {
    this.loadingState.set(true);
    this.errorState.set(null);

    try {
      await firstValueFrom(this.http.post(`${AUTH_URL}/signout`, {}, { withCredentials: true }));
    } catch (error) {
      this.errorState.set(getApiErrorMessage(error, 'Unable to sign out.'));
    } finally {
      this.userState.set(null);
      this.loadingState.set(false);
    }
  }

  async restoreSession(): Promise<void> {
    try {
      const response = await firstValueFrom(
        this.http.get<{ user: AuthenticatedUser }>(`${AUTH_URL}/me`, {
          withCredentials: true,
        }),
      );
      this.userState.set(response.user);
    } catch {
      this.userState.set(null);
    }
  }

  clearError(): void {
    this.errorState.set(null);
  }

  private async execute(
    request: Observable<{ user: AuthenticatedUser }>,
    fallback: string,
  ): Promise<AuthenticatedUser> {
    this.loadingState.set(true);
    this.errorState.set(null);

    try {
      const response = await firstValueFrom(request);
      this.userState.set(response.user);
      return response.user;
    } catch (error) {
      this.errorState.set(getApiErrorMessage(error, fallback));
      throw error;
    } finally {
      this.loadingState.set(false);
    }
  }
}
