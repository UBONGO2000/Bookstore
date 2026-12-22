import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'books',
    pathMatch: 'full',
  },
  {
    path: 'books',
    loadChildren: () => import('./features/books/books.routes').then((m) => m.routes),
  },
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.routes),
  },
  {
    path: '**',
    title: 'Page Not Found — Bookstore',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
