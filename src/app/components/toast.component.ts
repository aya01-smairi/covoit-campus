import { Component } from '@angular/core';
import { ToastService } from '../services/toast.service';

// Zone d'affichage des notifications (annoncée aux lecteurs d'écran grâce à aria-live)
@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div class="toast-zone" role="status" aria-live="polite">
      @if (toast.message(); as m) {
        <p class="toast" [class.erreur]="m.type === 'erreur'">{{ m.texte }}</p>
      }
    </div>
  `
})
export class ToastComponent {
  constructor(public toast: ToastService) {}
}
