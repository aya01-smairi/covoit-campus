import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, of, tap } from 'rxjs';
import { LigneReservation, Resultat, Trajet, Utilisateur } from '../models/trajet';

export const MESSAGE_SERVEUR = "Le serveur ne répond pas. Vérifie que l'API est lancée (npm run api).";

/**
 * Service qui communique avec l'API REST (backend Node.js + base SQL SQLite).
 * En développement, `ng serve` redirige /api vers http://localhost:3000 (voir proxy.conf.json).
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = '/api';
  private user: Utilisateur | null = null;

  constructor(private http: HttpClient) {
    const texte = localStorage.getItem('utilisateur');
    this.user = texte ? (JSON.parse(texte) as Utilisateur) : null;
  }

  // ----- utilisateur (profil gardé dans le navigateur, enregistré dans la base) -----
  get utilisateur(): Utilisateur | null {
    return this.user;
  }

  enregistrerUtilisateur(nom: string, telephone: string, etablissement: string): Observable<Utilisateur> {
    const corps = { id: this.user ? this.user.id : undefined, nom, telephone, etablissement };
    return this.http.post<Utilisateur>(`${this.base}/utilisateurs`, corps).pipe(
      tap(u => {
        this.user = u;
        localStorage.setItem('utilisateur', JSON.stringify(u));
      })
    );
  }

  // ----- trajets -----
  getTrajets(): Observable<Trajet[]> {
    return this.http.get<Trajet[]>(`${this.base}/trajets`);
  }

  getMesTrajets(): Observable<Trajet[]> {
    return this.http.get<Trajet[]>(`${this.base}/trajets/mes`, this.options());
  }

  ajouterTrajet(donnees: Omit<Trajet, 'id' | 'proprietaire' | 'conducteur' | 'telephone' | 'prises'>): Observable<Resultat> {
    return this.http.post<Resultat>(`${this.base}/trajets`, donnees, this.options()).pipe(catchError(e => this.enResultat(e)));
  }

  supprimerTrajet(id: number): Observable<Resultat> {
    return this.http.delete<Resultat>(`${this.base}/trajets/${id}`, this.options()).pipe(catchError(e => this.enResultat(e)));
  }

  // ----- réservations -----
  reserver(trajetId: number, places: number): Observable<Resultat> {
    return this.http.post<Resultat>(`${this.base}/reservations`, { trajetId, places }, this.options()).pipe(catchError(e => this.enResultat(e)));
  }

  getReservations(): Observable<LigneReservation[]> {
    return this.http.get<LigneReservation[]>(`${this.base}/reservations`, this.options());
  }

  annulerReservation(id: number): Observable<Resultat> {
    return this.http.delete<Resultat>(`${this.base}/reservations/${id}`, this.options()).pipe(catchError(e => this.enResultat(e)));
  }

  // ----- outils internes -----
  // l'utilisateur est identifié par l'en-tête X-User-Id (pas de mot de passe dans cette version)
  private options(): { headers: HttpHeaders } {
    return { headers: new HttpHeaders({ 'X-User-Id': String(this.user ? this.user.id : 0) }) };
  }

  // transforme une erreur HTTP en message lisible
  private enResultat(e: HttpErrorResponse): Observable<Resultat> {
    const message = e.error && e.error.message ? e.error.message : e.status === 0 ? MESSAGE_SERVEUR : 'Une erreur est survenue.';
    return of({ ok: false, message });
  }
}
