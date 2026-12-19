import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Trajet } from '../models/trajet';

export type ModeCarte = 'recherche' | 'reservation' | 'mien';

// Composant réutilisable : affiche un trajet sous forme de carte (billet).
// Il est utilisé dans 3 pages ; le "mode" change le bouton d'action.
@Component({
  selector: 'app-trajet-card',
  standalone: true,
  template: `
    <article class="trip" [attr.aria-label]="'Trajet de ' + t.depart + ' vers ' + t.arrivee + ' à ' + t.heure">
      <div class="when"><b>{{ t.heure }}</b><span>{{ dateTexte }}</span></div>
      <div class="route">
        <div class="stop"><i></i><strong>{{ t.depart }}</strong><small>Rendez-vous : {{ t.rdv || 'à convenir' }}</small></div>
        <div class="leg">{{ t.km }} km · {{ dureeTexte }}</div>
        <div class="stop"><i></i><strong>{{ t.arrivee }}</strong><small>Arrivée estimée : {{ arrivee }}</small></div>
      </div>
      <div class="info">
        <p class="price">{{ t.prix.toFixed(2) }} <small>TND / place</small></p>
        <p>{{ prixKm }} TND/km</p>
        <p>{{ libres > 0 ? libres + ' / ' + t.places + ' places libres' : 'Complet' }}</p>
      </div>
      <ul class="tags">
        <li><span aria-hidden="true">🚘</span> {{ t.voiture }}</li>
        <li><span aria-hidden="true">🧳</span> {{ t.bagages }}</li>
        <li><span aria-hidden="true">🚬</span> Fumeur : {{ t.fumeur }}</li>
        <li><span aria-hidden="true">👥</span> {{ t.cible }}</li>
      </ul>
      @if (t.remarque) {
        <p class="note">{{ t.remarque }}</p>
      }
      <footer>
        <span>Conducteur : {{ t.conducteur }}@if (mode !== 'recherche') { · {{ t.telephone }} }</span>
        <span class="act">
          @if (mode === 'recherche') {
            @if (libres > 0) {
              <select #nb aria-label="Nombre de places à réserver">
                @for (n of choix; track n) { <option>{{ n }}</option> }
              </select>
              <button (click)="reserver.emit(+nb.value)">Réserver</button>
            } @else {
              <strong>Complet</strong>
            }
          } @else if (mode === 'reservation') {
            <strong>{{ placesReservees }} place(s) = {{ (placesReservees * t.prix).toFixed(2) }} TND</strong>
            <button class="warn" (click)="annuler.emit()">Annuler</button>
          } @else {
            <button class="warn" (click)="supprimer.emit()">Supprimer</button>
          }
        </span>
      </footer>
    </article>
  `
})
export class TrajetCardComponent {
  @Input({ required: true }) t!: Trajet;
  @Input() mode: ModeCarte = 'recherche';
  @Input() placesReservees = 0;                       // utilisé dans « Mes réservations »
  @Output() reserver = new EventEmitter<number>();    // nombre de places choisi
  @Output() annuler = new EventEmitter<void>();
  @Output() supprimer = new EventEmitter<void>();

  get libres(): number {
    return this.t.places - this.t.prises;
  }

  get choix(): number[] {
    return Array.from({ length: this.libres }, (_, i) => i + 1);
  }

  get prixKm(): string {
    return this.t.km > 0 ? (this.t.prix / this.t.km).toFixed(2) : '-';
  }

  get dateTexte(): string {
    return new Date(this.t.date + 'T00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  get dureeTexte(): string {
    const m = this.t.duree;
    return m >= 60 ? Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') : m + ' min';
  }

  // heure d'arrivée = heure de départ + durée
  get arrivee(): string {
    const [h, mn] = this.t.heure.split(':').map(Number);
    const total = (h * 60 + mn + this.t.duree) % 1440;
    return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
  }
}
