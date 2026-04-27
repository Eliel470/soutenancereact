import express from 'express';
import pool from '../db';

const router = express.Router();

const initializeSchema = async () => {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS tarifs_speciaux (
        id INT AUTO_INCREMENT PRIMARY KEY,
        chambre_id INT NOT NULL,
        date_debut DATE NOT NULL,
        date_fin DATE NOT NULL,
        prix_nuit DECIMAL(10, 2) NOT NULL,
        priorite INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX (chambre_id),
        INDEX (date_debut, date_fin)
      )
    `);
    console.log('tarifs_speciaux table initialized');
  } catch (err) {
    console.error('Error initializing tarifs_speciaux:', err);
  }
};

initializeSchema();

// Get special prices for a room
router.get('/room/:roomId', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(
      'SELECT * FROM tarifs_speciaux WHERE chambre_id = ? ORDER BY date_debut ASC',
      [req.params.roomId]
    );
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la récupération des tarifs', error: err.message });
  }
});

// Add a special price rule
router.post('/', async (req, res) => {
  const { chambre_id, date_debut, date_fin, prix_nuit, priorite } = req.body;
  try {
    await pool.execute(
      'INSERT INTO tarifs_speciaux (chambre_id, date_debut, date_fin, prix_nuit, priorite, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [chambre_id, date_debut, date_fin, prix_nuit, priorite || 1]
    );
    res.status(201).json({ message: 'Tarif spécial ajouté avec succès' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de l\'ajout du tarif', error: err.message });
  }
});

// Delete a special price rule
router.delete('/:id', async (req, res) => {
  try {
    await pool.execute('DELETE FROM tarifs_speciaux WHERE id = ?', [req.params.id]);
    res.json({ message: 'Tarif spécial supprimé' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la suppression', error: err.message });
  }
});

export default router;
