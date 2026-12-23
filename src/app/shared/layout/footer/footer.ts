import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Authentication } from '../../../core/services/authentication';

@Component({
  imports: [RouterLink],
  selector: 'app-footer',
  styleUrl: './footer.scss',
  templateUrl: './footer.html',
})
export class Footer {
  readonly authentication = inject(Authentication);
}
