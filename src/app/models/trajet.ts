// Modèles de données (les "types" utilisés partout dans l'application)

export interface Trajet {
  id: number;
  proprietaire: number;   // id de l'utilisateur qui a publié le trajet
  conducteur: string;
  telephone: string;
  depart: string;
  arrivee: string;
  rdv: string;            // point de rendez-vous
  date: string;           // AAAA-MM-JJ
  heure: string;          // HH:MM
  km: number;             // kilométrage
  duree: number;          // durée en minutes
  prix: number;           // prix par place (TND)
  places: number;         // places proposées
  prises: number;         // places déjà réservées
  voiture: string;
  bagages: string;
  fumeur: string;
  cible: string;          // public : Mixte, Filles uniquement...
  remarque: string;
}

export interface Reservation {
  id: number;
  trajetId: number;
  places: number;
}

export interface LigneReservation {
  reservation: Reservation;
  trajet: Trajet;
}

export interface Utilisateur {
  id: number;
  nom: string;
  telephone: string;
  etablissement: string;
}

// Réponse type de l'API
export interface Resultat {
  ok: boolean;
  message: string;
  id?: number;
}
