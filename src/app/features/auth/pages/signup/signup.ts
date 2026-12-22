import { Component, inject, signal } from '@angular/core';
import { SignupRequest } from '../../../../shared/models/auth';
import { SignupForm } from '../../components/signup-form/signup-form';
import { Authentication } from '../../../../core/services/authentication';

@Component({
  imports: [SignupForm],
  selector: 'app-signup',
  styleUrl: './signup.scss',
  templateUrl: './signup.html',
})
export class Signup {
  private readonly authentication = inject(Authentication);

  readonly authMessage = signal('');
  readonly loading = this.authentication.loading;
  readonly error = this.authentication.error;

  async handleSignupComplete(signupData: SignupRequest): Promise<void> {
    this.authentication.clearError();
    this.authMessage.set('');

    try {
      const user = await this.authentication.signup(signupData);
      this.authMessage.set(`Account created for ${user.email}. You are now signed in.`);
    } catch {
      // The error message is exposed by the Authentication service.
    }
  }
}
