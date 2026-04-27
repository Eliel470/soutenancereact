import express from 'express';
import pool from '../db.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { user_id, chambre_id, date_arrivee, date_depart, demande_speciale } = req.body;

    // 1. Check for overlapping reservations
    const [overlap]: any = await pool.execute(`
      SELECT id FROM reservations 
      WHERE chambre_id = ? 
      AND statut != 'annulee'
      AND (
        (date_arrivee < ? AND date_depart > ?)
      )
    `, [chambre_id, date_depart, date_arrivee]);

    if (overlap.length > 0) {
      return res.status(400).json({ message: 'Cette chambre est déjà occupée pour ces dates.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO reservations (user_id, chambre_id, date_arrivee, date_depart, statut, demande_speciale, created_at) VALUES (?, ?, ?, ?, "en_attente", ?, NOW())',
      [user_id, chambre_id, date_arrivee, date_depart, demande_speciale || null]
    );

    // Notification for the user
    await pool.execute(
      'INSERT INTO notifications (user_id, title, message, type, created_at) VALUES (?, ?, ?, ?, NOW())',
      [user_id, 'Demande envoyée', 'Votre demande de réservation a été envoyée avec succès et est en attente de confirmation.', 'info']
    );

    res.status(201).json({ id: String((result as any).insertId) });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.get('/user/:id', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT r.*, h.nom as hotel_nom, h.id as hotel_id, c.type as chambre_type, c.prix as chambre_prix
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `, [req.params.id]);
    const reservations = rows.map((r: any) => ({ 
      ...r, 
      id: String(r.id), 
      user_id: String(r.user_id), 
      chambre_id: String(r.chambre_id),
      hotel_id: String(r.hotel_id)
    }));
    res.json(reservations);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.get('/manager/:id', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT r.*, h.nom as hotel_nom, c.type as chambre_type, c.prix as chambre_prix, u.nom as client_nom, u.prenom as client_prenom
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      JOIN users u ON r.user_id = u.id
      WHERE h.gerant_id = ?
      ORDER BY r.created_at DESC
    `, [req.params.id]);
    const reservations = rows.map((r: any) => ({ 
      ...r, 
      id: String(r.id), 
      user_id: String(r.user_id), 
      chambre_id: String(r.chambre_id) 
    }));
    res.json(reservations);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT r.*, h.nom as hotel_nom, h.adresse as hotel_adresse, c.type as chambre_type, c.prix as chambre_prix, u.nom as client_nom, u.prenom as client_prenom
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `, [req.params.id]);
    
    if (rows.length === 0) return res.status(404).json({ message: 'Réservation non trouvée' });
    
    const r = rows[0];
    r.id = String(r.id);
    r.user_id = String(r.user_id);
    r.chambre_id = String(r.chambre_id);
    
    res.json(r);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.put('/:id/status', async (req, res) => {
  try {
    const { status, rejection_reason } = req.body;
    await pool.execute('UPDATE reservations SET statut = ?, rejection_reason = ?, updated_at = NOW() WHERE id = ?', [status, rejection_reason || null, req.params.id]);

    // AUTOMATION: Update Room Status based on Reservation Status
    const [resData]: any = await pool.execute('SELECT chambre_id FROM reservations WHERE id = ?', [req.params.id]);
    if (resData.length > 0) {
      const chambreId = resData[0].chambre_id;
      if (status === 'terminee' || status === 'annulee' || status === 'refusee') {
        await pool.execute('UPDATE chambres SET statut = "libre" WHERE id = ?', [chambreId]);
      } else if (status === 'confirmee') {
        await pool.execute('UPDATE chambres SET statut = "occupée" WHERE id = ?', [chambreId]);
      }
    }

    // Send notification email
    try {
      const [rows]: any = await pool.execute(`
        SELECT r.*, h.nom as hotel_nom, u.email as client_email, u.nom as client_nom, u.prenom as client_prenom
        FROM reservations r
        JOIN chambres c ON r.chambre_id = c.id
        JOIN hotels h ON c.hotel_id = h.id
        JOIN users u ON r.user_id = u.id
        WHERE r.id = ?
      `, [req.params.id]);

      if (rows.length > 0) {
        const r = rows[0];
        const { emailService } = await import('../services/emailService.js');
        
        let customMessage = "";
        if (status === 'refusee' && rejection_reason) {
          customMessage = `Motif du rejet : ${rejection_reason}`;
        }

        await emailService.sendStatusUpdateEmail(
          r.client_email,
          `${r.client_prenom} ${r.client_nom}`,
          r.hotel_nom,
          status,
          customMessage
        );

        // --- NEW: In-app Notification ---
        const notificationTitle = status === 'confirmee' ? 'Réservation Confirmée !' : 
                                 status === 'refusee' ? 'Réservation Refusée' :
                                 status === 'annulee' ? 'Réservation Annulée' : 'Mise à jour de réservation';
        
        const notificationMsg = status === 'confirmee' 
          ? `Bonne nouvelle ! Votre séjour à l'hôtel ${r.hotel_nom} a été confirmé.` 
          : `Le statut de votre réservation à l'hôtel ${r.hotel_nom} est désormais : ${status}.`;

        await pool.execute(
          'INSERT INTO notifications (user_id, title, message, type, created_at) VALUES (?, ?, ?, ?, NOW())',
          [r.user_id, notificationTitle, notificationMsg, status === 'confirmee' ? 'success' : 'info']
        );
      }
    } catch (emailErr) {
      console.error('Failed to send status update email:', emailErr);
    }

    res.json({ message: 'Statut mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

export default router;
