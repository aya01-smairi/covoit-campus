// Connexion à la base SQLite + création des tables + données de démonstration.
// Utilise le module SQLite intégré à Node.js (aucune dépendance à installer).
let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (e) {
  console.error('Ce backend a besoin de Node.js 22.13 ou plus récent (module node:sqlite).');
  console.error('Version actuelle : ' + process.version + ' -> installe la version LTS depuis https://nodejs.org');
  process.exit(1);
}
const fs = require('fs');
const path = require('path');

const db = new DatabaseSync(process.env.DB_FILE || path.join(__dirname, 'covoit.db'));
db.exec('PRAGMA foreign_keys = ON');
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));

// date d'aujourd'hui + n jours (AAAA-MM-JJ)
function dateDans(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

// premier lancement : on charge les données de démonstration depuis backend/seed.json
// (jours_depuis_aujourdhui : 1 = demain, pour que les trajets restent toujours dans le futur)
if (db.prepare('SELECT COUNT(*) AS n FROM trajet').get().n === 0) {
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));

  const addUser = db.prepare('INSERT INTO utilisateur (nom, telephone, etablissement) VALUES (?, ?, ?)');
  const ids = {}; // clé du JSON -> id en base
  for (const u of seed.utilisateurs) {
    ids[u.cle] = addUser.run(u.nom, u.telephone, u.etablissement).lastInsertRowid;
  }

  const addTrip = db.prepare(`INSERT INTO trajet (conducteur_id, depart, arrivee, point_rdv, date_depart, heure_depart,
    distance_km, duree_min, prix_place, places_total, vehicule, bagages, fumeur, public_cible, remarque)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const tripIds = []; // position dans le JSON -> id en base
  for (const t of seed.trajets) {
    tripIds.push(addTrip.run(ids[t.conducteur], t.depart, t.arrivee, t.point_rdv, dateDans(t.jours_depuis_aujourdhui),
      t.heure_depart, t.distance_km, t.duree_min, t.prix_place, t.places_total, t.vehicule, t.bagages, t.fumeur,
      t.public_cible, t.remarque).lastInsertRowid);
  }

  // réservations de démonstration ("trajet" = numéro du trajet dans la liste, à partir de 1)
  const addResa = db.prepare('INSERT INTO reservation (trajet_id, passager_id, nb_places) VALUES (?, ?, ?)');
  for (const r of seed.reservations) addResa.run(tripIds[r.trajet - 1], ids[r.passager], r.nb_places);
}

module.exports = db;
