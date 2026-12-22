import { Component, signal } from '@angular/core';
import { SignupRequest } from '../../../../shared/models/auth';
import { SignupForm } from '../../components/signup-form/signup-form';

@Component({
  imports: [SignupForm],
  selector: 'app-signup',
  styleUrl: './signup.scss',
  templateUrl: './signup.html',
})
export class Signup {
  readonly authMessage = signal('');

  handleSignupComplete(signupData: SignupRequest): void {
    this.authMessage.set(
      `Demo account created for ${signupData.email}. No backend is connected yet.`,
    );
  }
}
