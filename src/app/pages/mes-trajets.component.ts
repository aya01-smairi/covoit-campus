import { Component, OnInit } from '@angular/core';
import { ApiService, MESSAGE_SERVEUR } from '../services/api.service';
import { ToastService } from '../services/toast.service';
import { Trajet } from '../models/trajet';
import { TrajetCardComponent } from '../components/trajet-card.component';
import { SkeletonComponent } from '../components/skeleton.component';

// Page « Mes trajets » : trajets publiés par l'utilisateur, avec suppression
@Component({
  selector: 'app-mes-trajets',
  standalone: true,
  imports: [TrajetCardComponent, SkeletonComponent],
  template: `
    <h2>Mes trajets publiés <span aria-hidden="true">🛣️</span></h2>
    <div class="list" [attr.aria-busy]="chargement">
      @if (chargement) {
        <app-skeleton [nombre]="2" />
      } @else if (erreur) {
        <p class="empty" role="alert">{{ erreur }} <button class="btn" type="button" (click)="charger()">Réessayer</button></p>
      } @else {
        @for (t of trajets; track t.id) {
          <app-trajet-card [t]="t" mode="mien" (supprimer)="supprimer(t.id)" />
        } @empty {
          <p class="empty">{{ api.utilisateur ? "Tu n'as publié aucun trajet." : 'Complète ton profil pour publier des trajets.' }}</p>
        }
      }
    </div>
  `
})
export class MesTrajetsComponent implements OnInit {
  trajets: Trajet[] = [];
  chargement = true;
  erreur = '';

  constructor(public api: ApiService, private toast: ToastService) {}

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.chargement = true;
    this.erreur = '';
    this.api.getMesTrajets().subscribe({
      next: l => {
        this.trajets = l;
        this.chargement = false;
      },
      error: () => {
        this.erreur = MESSAGE_SERVEUR;
        this.chargement = false;
      }
    });
  }

  supprimer(id: number): void {
    this.api.supprimerTrajet(id).subscribe(res => {
      this.toast.afficher(res.message, res.ok ? 'ok' : 'erreur');
      this.charger();
    });
  }
}
