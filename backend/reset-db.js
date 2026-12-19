// Supprime la base de données (elle sera recréée avec les données de démonstration au prochain lancement de l'API).
const fs = require('fs');
const path = require('path');
for (const f of ['covoit.db', 'covoit.db-wal', 'covoit.db-shm']) fs.rmSync(path.join(__dirname, f), { force: true });
console.log('Base de données supprimée. Relance « npm run api » pour la recréer.');
