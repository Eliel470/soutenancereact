import pool from './backend/db.js';

async function seedHistory() {
  try {
    console.log('🌱 Génération de données historiques pour les graphiques...');
    
    // S'assurer qu'il y a des chambres
    const [rooms]: any = await pool.execute('SELECT id, prix FROM chambres');
    if (rooms.length === 0) {
      console.log('⚠️ Aucune chambre trouvée pour le seed.');
      return;
    }

    // Créer des réservations confirmées sur les 6 derniers mois
    const statuses = ['confirmee'];
    const now = new Date();
    
    for (let i = 0; i < 20; i++) {
        const room = rooms[Math.floor(Math.random() * rooms.length)];
        const monthsAgo = Math.floor(Math.random() * 6);
        const day = Math.floor(Math.random() * 20) + 1;
        
        const arrivee = new Date(now.getFullYear(), now.getMonth() - monthsAgo, day);
        const depart = new Date(arrivee);
        depart.setDate(arrivee.getDate() + 3);

        await pool.execute(
            'INSERT INTO reservations (user_id, chambre_id, date_arrivee, date_depart, statut, created_at) VALUES (?, ?, ?, ?, ?, ?)',
            [3, room.id, arrivee.toISOString().split('T')[0], depart.toISOString().split('T')[0], 'confirmee', arrivee.toISOString()]
        );
    }

    console.log('✅ Données historiques générées avec succès !');
    process.exit(0);
  } catch (err) {
    console.error('❌ Erreur lors du seed:', err);
    process.exit(1);
  }
}

seedHistory();
