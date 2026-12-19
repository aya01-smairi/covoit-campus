import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../services/api.service';
import { ToastService } from '../services/toast.service';

// Page « Publier » : formulaire avec validation
@Component({
  selector: 'app-publier',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Tu conduis ? Publie ton trajet <span aria-hidden="true">🙌</span></h2>
    <p class="muted">Plus tu donnes de détails, plus vite tes places partent. Les champs obligatoires sont marqués d'une étoile.</p>

    <form class="grid" #form="ngForm" (ngSubmit)="publier()">
      <label>Ville / quartier de départ * <input name="depart" list="lieux" [(ngModel)]="f.depart" required></label>
      <label>Destination * <input name="arrivee" list="lieux" [(ngModel)]="f.arrivee" required></label>
      <label>Point de rendez-vous précis <input name="rdv" placeholder="ex. devant la station de métro" [(ngModel)]="f.rdv"></label>
      <label>Date de départ * <input type="date" name="date" [(ngModel)]="f.date" required></label>
      <label>Heure de départ * <input type="time" name="heure" [(ngModel)]="f.heure" required></label>
      <label>Distance (km) * <input type="number" name="km" min="1" step="0.1" [(ngModel)]="f.km" required></label>
      <label>Durée estimée (minutes) <input type="number" name="duree" min="5" placeholder="calculée si vide" [(ngModel)]="f.duree"></label>
      <label>Prix par place (TND) * <input type="number" name="prix" min="0" step="0.1" [(ngModel)]="f.prix" required></label>
      <label>Places proposées * <input type="number" name="places" min="1" max="6" [(ngModel)]="f.places" required></label>
      <label>Véhicule (marque, modèle) * <input name="voiture" [(ngModel)]="f.voiture" required></label>
      <label>Bagages
        <select name="bagages" [(ngModel)]="f.bagages">
          <option>Petits sacs</option><option>Valise acceptée</option><option>Aucun</option>
        </select>
      </label>
      <label>Fumeur
        <select name="fumeur" [(ngModel)]="f.fumeur"><option>Non</option><option>Oui</option></select>
      </label>
      <label>Public
        <select name="cible" [(ngModel)]="f.cible">
          <option>Mixte</option><option>Filles uniquement</option><option>Garçons uniquement</option>
        </select>
      </label>
      <label class="wide">Remarques
        <textarea name="remarque" rows="3" maxlength="200" [(ngModel)]="f.remarque"
                  placeholder="ponctualité, musique, arrêts possibles…"></textarea>
      </label>
      <p class="muted wide" aria-live="polite">{{ conseil }}</p>
      <button class="btn wide" [disabled]="form.invalid || envoi">
        {{ envoi ? 'Publication en cours…' : 'Publier le trajet' }}
      </button>
    </form>
  `
})
export class PublierComponent {
  envoi = false;
  f = {
    depart: '', arrivee: '', rdv: '', date: '', heure: '',
    km: null as number | null, duree: null as number | null, prix: null as number | null,
    places: 3, voiture: '', bagages: 'Petits sacs', fumeur: 'Non', cible: 'Mixte', remarque: ''
  };

  constructor(private api: ApiService, private router: Router, private toast: ToastService) {}

  // conseil de prix : on partage environ 0,18 TND par km entre le conducteur et les passagers
  get conseil(): string {
    const km = this.f.km ?? 0;
    if (km <= 0) {
      return '';
    }
    const prix = ((km * 0.18) / ((this.f.places || 1) + 1)).toFixed(2);
    return `Prix indicatif : ${prix} TND par place (partage du carburant). Tu restes libre de choisir ton prix.`;
  }

  publier(): void {
    const f = this.f;
    if (!this.api.utilisateur) {
      this.toast.afficher('Complète d’abord ton profil pour publier un trajet.', 'erreur');
      this.router.navigate(['/profil']);
      return;
    }
    if (f.depart.trim().toLowerCase() === f.arrivee.trim().toLowerCase()) {
      this.toast.afficher('Le départ et l’arrivée doivent être différents.', 'erreur');
      return;
    }
    if (new Date(f.date + 'T' + f.heure) < new Date()) {
      this.toast.afficher('Cette date de départ est déjà passée.', 'erreur');
      return;
    }
    const km = f.km ?? 0;
    const duree = f.duree || Math.max(5, Math.round((km / 50) * 60));   // durée vide : vitesse moyenne de 50 km/h

    this.envoi = true;
    this.api.ajouterTrajet({
      depart: f.depart.trim(), arrivee: f.arrivee.trim(), rdv: f.rdv.trim(), date: f.date, heure: f.heure,
      km, duree, prix: f.prix ?? 0, places: f.places, voiture: f.voiture.trim(),
      bagages: f.bagages, fumeur: f.fumeur, cible: f.cible, remarque: f.remarque.trim()
    }).subscribe(res => {
      this.envoi = false;
      this.toast.afficher(res.message, res.ok ? 'ok' : 'erreur');
      if (res.ok) {
        this.router.navigate(['/mes-trajets']);
      }
    });
  }
}
