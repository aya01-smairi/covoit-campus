// API REST de CoVoit Campus : Node.js (module http) + base SQL SQLite.
// Lancer avec :  node backend/server.js   (ou  npm run api)
const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const DIST = path.join(__dirname, '..', 'dist', 'covoit-campus', 'browser');   // site Angular compilé

// Requête SQL commune : un trajet avec son conducteur et le nombre de places déjà réservées.
// Les alias (AS ...) donnent directement les noms utilisés par le frontend.
const SELECT_TRAJET = `
  SELECT t.id, t.conducteur_id AS proprietaire, u.nom AS conducteur, u.telephone,
         t.depart, t.arrivee, t.point_rdv AS rdv, t.date_depart AS date, t.heure_depart AS heure,
         t.distance_km AS km, t.duree_min AS duree, t.prix_place AS prix, t.places_total AS places,
         COALESCE((SELECT SUM(r.nb_places) FROM reservation r WHERE r.trajet_id = t.id), 0) AS prises,
         t.vehicule AS voiture, t.bagages, t.fumeur, t.public_cible AS cible, t.remarque
  FROM trajet t JOIN utilisateur u ON u.id = t.conducteur_id`;

const BAGAGES = ['Aucun', 'Petits sacs', 'Valise acceptée'];
const FUMEUR = ['Non', 'Oui'];
const CIBLES = ['Mixte', 'Filles uniquement', 'Garçons uniquement'];

// ---------- petits outils ----------
function envoyer(res, code, donnees) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-User-Id',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS'
  });
  res.end(JSON.stringify(donnees));
}
const erreur = (res, code, message) => envoyer(res, code, { ok: false, message });

function lireCorps(req) {
  return new Promise((resolve, reject) => {
    let texte = '';
    req.on('data', morceau => {
      texte += morceau;
      if (texte.length > 100000) { reject(new Error('Corps trop gros')); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(texte ? JSON.parse(texte) : {}); } catch (e) { reject(new Error('JSON invalide')); }
    });
  });
}

// utilisateur identifié par l'en-tête X-User-Id (pas de mot de passe dans cette version)
function utilisateurCourant(req) {
  const id = Number(req.headers['x-user-id']) || 0;
  return db.prepare('SELECT id, nom, telephone, etablissement FROM utilisateur WHERE id = ?').get(id) || null;
}
const PROFIL_MANQUANT = 'Profil introuvable : enregistre-le dans la page Profil.';
const texte = v => (typeof v === 'string' ? v.trim() : '');

// ---------- routes de l'API ----------
async function api(req, res, url) {
  const morceaux = url.pathname.split('/').filter(Boolean);   // ex. ['api', 'trajets', '3']
  const ressource = morceaux[1];
  const id = Number(morceaux[2]);
  const methode = req.method;

  // ----- utilisateurs -----
  if (ressource === 'utilisateurs' && methode === 'POST') {
    const b = await lireCorps(req);
    const nom = texte(b.nom), telephone = texte(b.telephone), etab = texte(b.etablissement);
    if (!nom || !telephone) return erreur(res, 400, 'Le nom et le téléphone sont obligatoires.');
    const existe = b.id && db.prepare('SELECT id FROM utilisateur WHERE id = ?').get(Number(b.id));
    let idUser;
    if (existe) {
      db.prepare('UPDATE utilisateur SET nom = ?, telephone = ?, etablissement = ? WHERE id = ?').run(nom, telephone, etab, existe.id);
      idUser = existe.id;
    } else {
      idUser = db.prepare('INSERT INTO utilisateur (nom, telephone, etablissement) VALUES (?, ?, ?)').run(nom, telephone, etab).lastInsertRowid;
    }
    return envoyer(res, 200, { id: Number(idUser), nom, telephone, etablissement: etab });
  }

  // ----- trajets -----
  if (ressource === 'trajets') {
    if (methode === 'GET' && morceaux[2] === 'mes') {
      const user = utilisateurCourant(req);
      if (!user) return envoyer(res, 200, []);
      const lignes = db.prepare(SELECT_TRAJET + ' WHERE t.conducteur_id = ? ORDER BY t.date_depart, t.heure_depart').all(user.id);
      return envoyer(res, 200, lignes);
    }
    if (methode === 'GET') {
      return envoyer(res, 200, db.prepare(SELECT_TRAJET + ' ORDER BY t.date_depart, t.heure_depart').all());
    }
    if (methode === 'POST') {
      const user = utilisateurCourant(req);
      if (!user) return erreur(res, 401, PROFIL_MANQUANT);
      const b = await lireCorps(req);
      const t = { depart: texte(b.depart), arrivee: texte(b.arrivee), rdv: texte(b.rdv), date: texte(b.date), heure: texte(b.heure),
        km: Number(b.km), duree: Number(b.duree), prix: Number(b.prix), places: Number(b.places),
        voiture: texte(b.voiture), bagages: b.bagages, fumeur: b.fumeur, cible: b.cible, remarque: texte(b.remarque).slice(0, 200) };
      if (!t.depart || !t.arrivee || !t.voiture) return erreur(res, 400, 'Départ, destination et véhicule sont obligatoires.');
      if (t.depart.toLowerCase() === t.arrivee.toLowerCase()) return erreur(res, 400, "Le départ et l'arrivée doivent être différents.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date) || !/^\d{2}:\d{2}$/.test(t.heure)) return erreur(res, 400, 'Date ou heure invalide.');
      if (new Date(t.date + 'T' + t.heure) < new Date()) return erreur(res, 400, 'Cette date de départ est déjà passée.');
      if (!(t.km > 0)) return erreur(res, 400, 'La distance doit être supérieure à 0.');
      if (!(t.prix >= 0)) return erreur(res, 400, 'Le prix est invalide.');
      if (!Number.isInteger(t.places) || t.places < 1 || t.places > 6) return erreur(res, 400, 'Le nombre de places doit être entre 1 et 6.');
      if (!BAGAGES.includes(t.bagages) || !FUMEUR.includes(t.fumeur) || !CIBLES.includes(t.cible)) return erreur(res, 400, 'Option invalide.');
      if (!(t.duree > 0)) t.duree = Math.max(5, Math.round((t.km / 50) * 60));   // durée vide : 50 km/h en moyenne
      t.duree = Math.round(t.duree);
      const r = db.prepare(`INSERT INTO trajet (conducteur_id, depart, arrivee, point_rdv, date_depart, heure_depart, distance_km,
        duree_min, prix_place, places_total, vehicule, bagages, fumeur, public_cible, remarque)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(user.id, t.depart, t.arrivee, t.rdv, t.date, t.heure, t.km, t.duree, t.prix, t.places, t.voiture, t.bagages, t.fumeur, t.cible, t.remarque);
      return envoyer(res, 201, { ok: true, message: 'Ton trajet est publié !', id: Number(r.lastInsertRowid) });
    }
    if (methode === 'DELETE' && id) {
      const user = utilisateurCourant(req);
      if (!user) return erreur(res, 401, PROFIL_MANQUANT);
      const r = db.prepare('DELETE FROM trajet WHERE id = ? AND conducteur_id = ?').run(id, user.id);   // les réservations sont supprimées en cascade
      return r.changes ? envoyer(res, 200, { ok: true, message: 'Trajet supprimé.' }) : erreur(res, 404, 'Trajet introuvable ou non autorisé.');
    }
  }

  // ----- réservations -----
  if (ressource === 'reservations') {
    const user = utilisateurCourant(req);
    if (!user) return methode === 'GET' ? envoyer(res, 200, []) : erreur(res, 401, PROFIL_MANQUANT);

    if (methode === 'GET') {
      const lignes = db.prepare('SELECT id, trajet_id, nb_places FROM reservation WHERE passager_id = ? ORDER BY id DESC').all(user.id);
      const resultat = lignes.map(r => ({
        reservation: { id: r.id, trajetId: r.trajet_id, places: r.nb_places },
        trajet: db.prepare(SELECT_TRAJET + ' WHERE t.id = ?').get(r.trajet_id)
      }));
      return envoyer(res, 200, resultat);
    }
    if (methode === 'POST') {
      const b = await lireCorps(req);
      const trajetId = Number(b.trajetId), nb = Number(b.places);
      if (!Number.isInteger(nb) || nb < 1) return erreur(res, 400, 'Nombre de places invalide.');
      // transaction : on vérifie les places et on réserve sans qu'un autre étudiant puisse passer entre les deux
      db.exec('BEGIN IMMEDIATE');
      try {
        const t = db.prepare(SELECT_TRAJET + ' WHERE t.id = ?').get(trajetId);
        let message = '';
        if (!t) message = 'Trajet introuvable.';
        else if (t.proprietaire === user.id) message = 'Tu ne peux pas réserver ton propre trajet.';
        else if (t.places - t.prises < nb) message = "Il n'y a plus assez de places.";
        if (message) { db.exec('ROLLBACK'); return erreur(res, 409, message); }
        db.prepare('INSERT INTO reservation (trajet_id, passager_id, nb_places) VALUES (?, ?, ?)').run(trajetId, user.id, nb);
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      return envoyer(res, 201, { ok: true, message: 'Réservation confirmée ! Le contact du conducteur est dans « Mes réservations ».' });
    }
    if (methode === 'DELETE' && id) {
      const r = db.prepare('DELETE FROM reservation WHERE id = ? AND passager_id = ?').run(id, user.id);
      return r.changes ? envoyer(res, 200, { ok: true, message: 'Réservation annulée.' }) : erreur(res, 404, 'Réservation introuvable.');
    }
  }

  return erreur(res, 404, 'Route inconnue.');
}

// ---------- fichiers du site Angular (après « npm run build ») ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain' };

function fichierStatique(req, res, url) {
  if (!fs.existsSync(DIST)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end("Site non compilé : lance « npm run build » (ou « npm start » pour le mode développement sur http://localhost:4200).");
  }
  let chemin = path.join(DIST, decodeURIComponent(url.pathname));
  if (!chemin.startsWith(DIST)) { res.writeHead(403); return res.end(); }   // protection contre ../
  if (!fs.existsSync(chemin) || fs.statSync(chemin).isDirectory()) chemin = path.join(DIST, 'index.html');   // routes Angular
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(chemin)] || 'application/octet-stream' });
  fs.createReadStream(chemin).pipe(res);
}

// ---------- serveur ----------
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') return envoyer(res, 204, {});
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else fichierStatique(req, res, url);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) erreur(res, e.message === 'JSON invalide' ? 400 : 500, e.message === 'JSON invalide' ? 'Données invalides.' : 'Erreur du serveur.');
  }
}).listen(PORT, () => console.log('API CoVoit Campus : http://localhost:' + PORT + '/api/trajets'));
