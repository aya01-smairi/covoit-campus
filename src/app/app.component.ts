import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar.component';
import { ToastComponent } from './components/toast.component';

// Composant racine : lien d'accès rapide, menu commun, zone des pages et notifications
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ToastComponent],
  template: `
    <a class="skip" href="#contenu" (click)="allerAuContenu($event)">Aller au contenu</a>
    <app-navbar />
    <main id="contenu" tabindex="-1">
      <router-outlet></router-outlet>
    </main>
    <datalist id="lieux">
      <option value="SUP'COM Ghazala"></option><option value="ENIT Belvédère"></option>
      <option value="INSAT Centre Urbain Nord"></option><option value="FST El Manar"></option>
      <option value="ESPRIT Ghazala"></option><option value="Tunis centre"></option><option value="Ariana"></option>
      <option value="La Marsa"></option><option value="Ben Arous"></option><option value="La Manouba"></option>
      <option value="Le Bardo"></option><option value="Lac 1"></option><option value="El Mourouj"></option>
      <option value="Nabeul"></option><option value="Sousse"></option>
    </datalist>
    <app-toast />
  `
})
export class AppComponent {
  // lien « Aller au contenu » (accessibilité clavier)
  allerAuContenu(e: Event): void {
    e.preventDefault();
    document.getElementById('contenu')?.focus();
  }
}
