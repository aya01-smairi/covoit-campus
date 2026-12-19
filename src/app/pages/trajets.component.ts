import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, MESSAGE_SERVEUR } from '../services/api.service';
import { ToastService } from '../services/toast.service';
import { Trajet } from '../models/trajet';
import { TrajetCardComponent } from '../components/trajet-card.component';
import { SkeletonComponent } from '../components/skeleton.component';

// Page d'accueil : recherche, filtres, tri et réservation
@Component({
  selector: 'app-trajets',
  standalone: true,
  imports: [FormsModule, TrajetCardComponent, SkeletonComponent],
  template: `
    <h2>Où tu vas aujourd’hui ? <span aria-hidden="true">🚗</span></h2>
    <p class="muted">Partage la route et les frais avec des étudiants de ta fac.</p>

    <form class="bar" aria-label="Filtres de recherche">
      <label>Départ <input name="depart" list="lieux" placeholder="ex. Ariana" [(ngModel)]="filtre.depart"></label>
      <label>Arrivée <input name="arrivee" list="lieux" placeholder="ex. SUP'COM Ghazala" [(ngModel)]="filtre.arrivee"></label>
      <label>Date <input type="date" name="date" [(ngModel)]="filtre.date"></label>
      <label>Prix max (TND) <input type="number" name="prixMax" min="0" step="0.5" [(ngModel)]="filtre.prixMax"></label>
      <label>Places minimum <input type="number" name="placesMin" min="1" max="6" [(ngModel)]="filtre.placesMin"></label>
      <label>Trier par
        <select name="tri" [(ngModel)]="filtre.tri">
          <option value="heure">Date et heure</option>
          <option value="prix">Prix</option>
          <option value="km">Distance</option>
        </select>
      </label>
    </form>

    @if (!chargement && !erreur) {
      <p class="muted" aria-live="polite">{{ resultats.length }} trajet(s) trouvé(s)</p>
    }
    <div class="list" [attr.aria-busy]="chargement">
      @if (chargement) {
        <app-skeleton [nombre]="3" />
      } @else if (erreur) {
        <p class="empty" role="alert">{{ erreur }} <button class="btn" type="button" (click)="charger()">Réessayer</button></p>
      } @else {
        @for (t of resultats; track t.id) {
          <app-trajet-card [t]="t" mode="recherche" (reserver)="reserver(t, $event)" />
        } @empty {
          <p class="empty">Aucun trajet pour le moment. Change tes filtres ou publie le tien !</p>
        }
      }
    </div>
  `
})
export class TrajetsComponent implements OnInit {
  tous: Trajet[] = [];
  chargement = true;
  erreur = '';
  filtre = { depart: '', arrivee: '', date: '', prixMax: null as number | null, placesMin: 1, tri: 'heure' };

  constructor(private api: ApiService, private router: Router, private toast: ToastService) {}

  ngOnInit(): void {
    this.charger();
  }

  // silencieux = true : on met à jour la liste sans réafficher les squelettes
  charger(silencieux = false): void {
    if (!silencieux) {
      this.chargement = true;
    }
    this.erreur = '';
    this.api.getTrajets().subscribe({
      next: liste => {
        this.tous = liste;
        this.chargement = false;
      },
      error: () => {
        this.erreur = MESSAGE_SERVEUR;
        this.chargement = false;
      }
    });
  }

  // liste filtrée et triée (recalculée à chaque changement des filtres)
  get resultats(): Trajet[] {
    const f = this.filtre;
    const maintenant = new Date().getTime();
    const dep = f.depart.trim().toLowerCase();
    const arr = f.arrivee.trim().toLowerCase();
    const heureDe = (t: Trajet) => new Date(t.date + 'T' + t.heure).getTime();

    return this.tous
      .filter(t => heureDe(t) > maintenant)                                  // trajets à venir
      .filter(t => !dep || t.depart.toLowerCase().includes(dep))
      .filter(t => !arr || t.arrivee.toLowerCase().includes(arr))
      .filter(t => !f.date || t.date === f.date)
      .filter(t => f.prixMax === null || t.prix <= f.prixMax)
      .filter(t => t.places - t.prises >= (f.placesMin || 1))
      .sort((a, b) => f.tri === 'prix' ? a.prix - b.prix : f.tri === 'km' ? a.km - b.km : heureDe(a) - heureDe(b));
  }

  reserver(t: Trajet, nb: number): void {
    if (!this.api.utilisateur) {
      this.toast.afficher('Complète d’abord ton profil pour pouvoir réserver.', 'erreur');
      this.router.navigate(['/profil']);
      return;
    }
    this.api.reserver(t.id, nb).subscribe(res => {
      this.toast.afficher(res.message, res.ok ? 'ok' : 'erreur');
      this.charger(true);
    });
  }
}
