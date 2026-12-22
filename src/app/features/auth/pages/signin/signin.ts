import { Component, signal } from '@angular/core';
import { SigninRequest } from '../../../../shared/models/auth';
import { SigninForm } from '../../components/signin-form/signin-form';

@Component({
  imports: [SigninForm],
  selector: 'app-signin',
  styleUrl: './signin.scss',
  templateUrl: './signin.html',
})
export class Signin {
  readonly authMessage = signal('');

  handleSigninComplete(signinData: SigninRequest): void {
    this.authMessage.set(
      `Demo sign-in successful for ${signinData.email}. No backend is connected yet.`,
    );
  }
}
