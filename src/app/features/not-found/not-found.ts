import { Component, RESPONSE_INIT, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink, MatButtonModule],
  selector: 'app-not-found',
  template: `
    <section class="not-found" aria-labelledby="not-found-title">
      <p class="code">404</p>
      <h1 id="not-found-title">Page not found</h1>
      <p>The page you are looking for does not exist or has been moved.</p>
      <a mat-raised-button color="primary" routerLink="/books">Back to the catalog</a>
    </section>
  `,
  styles: `
    .not-found {
      max-width: 32rem;
      margin: 4rem auto;
      padding: 2rem 1rem;
      text-align: center;
    }

    .code {
      margin: 0;
      font-size: 4rem;
      font-weight: 600;
      line-height: 1;
      color: var(--mat-sys-primary, #3f51b5);
    }

    h1 {
      margin: 1rem 0 0.5rem;
    }

    p {
      margin: 0 0 1.5rem;
    }
  `,
})
export class NotFound {
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  constructor() {
    if (this.responseInit) {
      this.responseInit.status = 404;
    }
  }
}
