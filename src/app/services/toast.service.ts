import { Injectable, signal } from '@angular/core';

export interface Message {
  texte: string;
  type: 'ok' | 'erreur';
}

// Petites notifications à l'écran (remplace les alert() du navigateur)
@Injectable({ providedIn: 'root' })
export class ToastService {
  message = signal<Message | null>(null);
  private minuteur: ReturnType<typeof setTimeout> | undefined;

  afficher(texte: string, type: 'ok' | 'erreur' = 'ok'): void {
    this.message.set({ texte, type });
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => this.message.set(null), 4500);
  }
}
