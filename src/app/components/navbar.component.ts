import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

// Barre de navigation : menu horizontal sur ordinateur, bouton « Menu » sur mobile
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="top">
      <h1>
        <a routerLink="/" class="logo" aria-label="CoVoit Campus, accueil">CoVoit<span>Campus</span></a>
      </h1>
      <button class="menu-btn" type="button" aria-controls="menu" [attr.aria-expanded]="ouvert" (click)="ouvert = !ouvert">
        <span aria-hidden="true">{{ ouvert ? '✖' : '☰' }}</span> Menu
      </button>
      <nav id="menu" aria-label="Navigation principale" [class.ouvert]="ouvert" (click)="ouvert = false">
        <a routerLink="/" routerLinkActive="on" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">
          <span aria-hidden="true">🚗</span> Trajets</a>
        <a routerLink="/publier" routerLinkActive="on" ariaCurrentWhenActive="page"><span aria-hidden="true">➕</span> Publier</a>
        <a routerLink="/mes-reservations" routerLinkActive="on" ariaCurrentWhenActive="page">
          <span aria-hidden="true">🎟️</span> Mes réservations</a>
        <a routerLink="/mes-trajets" routerLinkActive="on" ariaCurrentWhenActive="page">
          <span aria-hidden="true">🛣️</span> Mes trajets</a>
        <a routerLink="/profil" routerLinkActive="on" ariaCurrentWhenActive="page"><span aria-hidden="true">😎</span> Profil</a>
      </nav>
    </header>
  `
})
export class NavbarComponent {
  ouvert = false;   // menu mobile ouvert ou fermé
}
