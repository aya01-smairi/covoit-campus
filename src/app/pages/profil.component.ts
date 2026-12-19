import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, MESSAGE_SERVEUR } from '../services/api.service';
import { ToastService } from '../services/toast.service';

// Page « Profil » : nom et téléphone, nécessaires pour publier ou réserver
@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2>Ton profil <span aria-hidden="true">😎</span></h2>
    <p class="muted">Ton nom et ton téléphone sont montrés aux passagers qui réservent ton trajet.</p>
    <form class="grid" #form="ngForm" (ngSubmit)="enregistrer()">
      <label>Nom et prénom * <input name="nom" autocomplete="name" [(ngModel)]="f.nom" required></label>
      <label>Téléphone * <input name="telephone" type="tel" autocomplete="tel" [(ngModel)]="f.telephone" required></label>
      <label class="wide">Établissement <input name="etablissement" placeholder="ex. SUP'COM" [(ngModel)]="f.etablissement"></label>
      <button class="btn wide" [disabled]="form.invalid || envoi">{{ envoi ? 'Enregistrement…' : 'Enregistrer' }}</button>
    </form>
  `
})
export class ProfilComponent {
  envoi = false;
  f = { nom: '', telephone: '', etablissement: '' };

  constructor(private api: ApiService, private router: Router, private toast: ToastService) {
    const u = api.utilisateur;
    if (u) {
      this.f = { nom: u.nom || '', telephone: u.telephone || '', etablissement: u.etablissement || '' };
    }
  }

  enregistrer(): void {
    this.envoi = true;
    this.api.enregistrerUtilisateur(this.f.nom.trim(), this.f.telephone.trim(), this.f.etablissement.trim()).subscribe({
      next: () => {
        this.envoi = false;
        this.toast.afficher('Profil enregistré !');
        this.router.navigate(['/']);
      },
      error: e => {
        this.envoi = false;
        this.toast.afficher(e.error && e.error.message ? e.error.message : MESSAGE_SERVEUR, 'erreur');
      }
    });
  }
}
