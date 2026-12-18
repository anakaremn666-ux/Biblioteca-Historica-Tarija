import { inject } from '@angular/core';
import { Router, type Routes } from '@angular/router';
import { AuthService } from './services/auth.service';

const requiereSesion = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.estaAutenticado() ? true : router.parseUrl('/login');
};

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    loadComponent: () => import('./login/login.page').then(m => m.LoginPage)
  },
  {
    path: 'folder/:folder',
    canActivate: [requiereSesion],
    loadComponent: () => import('./folder/folder.page').then(m => m.FolderPage)
  },
  {
    path: '**',
    redirectTo: 'login'
  }
];
