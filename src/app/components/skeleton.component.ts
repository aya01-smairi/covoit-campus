import { Component, Input } from '@angular/core';

// Cartes « fantômes » affichées pendant le chargement des données
@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    <p class="muted" role="status">Chargement des trajets…</p>
    @for (n of cartes; track n) {
      <div class="skeleton" aria-hidden="true"></div>
    }
  `
})
export class SkeletonComponent {
  cartes: number[] = [1, 2, 3];

  @Input() set nombre(valeur: number) {
    this.cartes = Array.from({ length: valeur }, (_, i) => i + 1);
  }
}
