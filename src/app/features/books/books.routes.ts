import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Book Catalog — Bookstore',
    loadComponent: () => import('./pages/list/list').then((m) => m.List),
  },
];
