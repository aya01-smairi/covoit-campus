import { Component, OnInit } from '@angular/core';
import { ApiService, MESSAGE_SERVEUR } from '../services/api.service';
import { ToastService } from '../services/toast.service';
import { LigneReservation } from '../models/trajet';
import { TrajetCardComponent } from '../components/trajet-card.component';
import { SkeletonComponent } from '../components/skeleton.component';

// Page « Mes réservations » : liste et annulation
@Component({
  selector: 'app-mes-reservations',
  standalone: true,
  imports: [TrajetCardComponent, SkeletonComponent],
  template: `
    <h2>Mes réservations <span aria-hidden="true">🎟️</span></h2>
    <div class="list" [attr.aria-busy]="chargement">
      @if (chargement) {
        <app-skeleton [nombre]="2" />
      } @else if (erreur) {
        <p class="empty" role="alert">{{ erreur }} <button class="btn" type="button" (click)="charger()">Réessayer</button></p>
      } @else {
        @for (l of lignes; track l.reservation.id) {
          <app-trajet-card [t]="l.trajet" mode="reservation" [placesReservees]="l.reservation.places"
                           (annuler)="annuler(l.reservation.id)" />
        } @empty {
          <p class="empty">Aucune réservation pour le moment.</p>
        }
      }
    </div>
  `
})
export class MesReservationsComponent implements OnInit {
  lignes: LigneReservation[] = [];
  chargement = true;
  erreur = '';

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement = true;
    this.erreur = '';
    this.api.getReservations().subscribe({
      next: l => {
        this.lignes = l;
        this.chargement = false;
      },
      error: () => {
        this.erreur = MESSAGE_SERVEUR;
        this.chargement = false;
      }
    });
  }

  annuler(id: number): void {
    this.api.annulerReservation(id).subscribe(res => {
      this.toast.afficher(res.message, res.ok ? 'ok' : 'erreur');
      this.charger();
    });
  }
}
