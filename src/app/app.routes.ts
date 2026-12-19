import { Routes } from '@angular/router';

// Une route = une page du sitemap (Objectif 2).
// Lazy loading : chaque page est dans un fichier JavaScript séparé, chargé seulement quand on en a besoin (code splitting).
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/trajets.component').then(m => m.TrajetsComponent),
    title: 'Trajets – CoVoit Campus'
  },
  {
    path: 'publier',
    loadComponent: () => import('./pages/publier.component').then(m => m.PublierComponent),
    title: 'Publier – CoVoit Campus'
  },
  {
    path: 'mes-reservations',
    loadComponent: () => import('./pages/mes-reservations.component').then(m => m.MesReservationsComponent),
    title: 'Mes réservations – CoVoit Campus'
  },
  {
    path: 'mes-trajets',
    loadComponent: () => import('./pages/mes-trajets.component').then(m => m.MesTrajetsComponent),
    title: 'Mes trajets – CoVoit Campus'
  },
  {
    path: 'profil',
    loadComponent: () => import('./pages/profil.component').then(m => m.ProfilComponent),
    title: 'Profil – CoVoit Campus'
  },
  { path: '**', redirectTo: '' }
];
