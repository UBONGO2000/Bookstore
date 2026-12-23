import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SigninRequest } from '../../../../shared/models/auth';
import { SigninForm } from '../../components/signin-form/signin-form';
import { Authentication } from '../../../../core/services/authentication';

@Component({
  imports: [SigninForm],
  selector: 'app-signin',
  styleUrl: './signin.scss',
  templateUrl: './signin.html',
})
export class Signin {
  private readonly authentication = inject(Authentication);
  private readonly router = inject(Router);

  readonly authMessage = signal('');
  readonly loading = this.authentication.loading;
  readonly error = this.authentication.error;

  async handleSigninComplete(signinData: SigninRequest): Promise<void> {
    this.authentication.clearError();
    this.authMessage.set('');

    try {
      const user = await this.authentication.signin(signinData);
      this.authMessage.set(`Signed in as ${user.email}.`);
      await this.router.navigate(['/books']);
    } catch {
      // The error message is exposed by the Authentication service.
    }
  }
}
