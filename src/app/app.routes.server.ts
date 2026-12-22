import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'books',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'auth/signin',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'auth/signup',
    renderMode: RenderMode.Prerender,
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
  },
];
