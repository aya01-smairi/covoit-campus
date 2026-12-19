-- CoVoit Campus : schéma de la base de données relationnelle (SQLite)
-- Trois tables liées par des clés étrangères :
--   utilisateur 1 --- N trajet        (un conducteur publie plusieurs trajets)
--   utilisateur 1 --- N reservation   (un passager fait plusieurs réservations)
--   trajet      1 --- N reservation   (un trajet reçoit plusieurs réservations)

CREATE TABLE IF NOT EXISTS utilisateur (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  nom            TEXT NOT NULL,
  telephone      TEXT NOT NULL,
  etablissement  TEXT DEFAULT '',
  cree_le        TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS trajet (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  conducteur_id  INTEGER NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
  depart         TEXT NOT NULL,
  arrivee        TEXT NOT NULL,
  point_rdv      TEXT DEFAULT '',
  date_depart    TEXT NOT NULL,                              -- AAAA-MM-JJ
  heure_depart   TEXT NOT NULL,                              -- HH:MM
  distance_km    REAL NOT NULL CHECK (distance_km > 0),      -- kilométrage
  duree_min      INTEGER NOT NULL CHECK (duree_min > 0),
  prix_place     REAL NOT NULL CHECK (prix_place >= 0),      -- TND par place
  places_total   INTEGER NOT NULL CHECK (places_total BETWEEN 1 AND 6),
  vehicule       TEXT NOT NULL,
  bagages        TEXT NOT NULL DEFAULT 'Petits sacs' CHECK (bagages IN ('Aucun', 'Petits sacs', 'Valise acceptée')),
  fumeur         TEXT NOT NULL DEFAULT 'Non'         CHECK (fumeur IN ('Non', 'Oui')),
  public_cible   TEXT NOT NULL DEFAULT 'Mixte'       CHECK (public_cible IN ('Mixte', 'Filles uniquement', 'Garçons uniquement')),
  remarque       TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS reservation (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  trajet_id      INTEGER NOT NULL REFERENCES trajet(id) ON DELETE CASCADE,
  passager_id    INTEGER NOT NULL REFERENCES utilisateur(id) ON DELETE CASCADE,
  nb_places      INTEGER NOT NULL CHECK (nb_places >= 1),
  cree_le        TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_trajet_date ON trajet (date_depart, heure_depart);
CREATE INDEX IF NOT EXISTS idx_reservation_trajet ON reservation (trajet_id);
CREATE INDEX IF NOT EXISTS idx_reservation_passager ON reservation (passager_id);

-- Places libres d'un trajet :
--   SELECT t.places_total - COALESCE(SUM(r.nb_places), 0) AS places_libres
--   FROM trajet t LEFT JOIN reservation r ON r.trajet_id = t.id
--   WHERE t.id = ? GROUP BY t.id;
