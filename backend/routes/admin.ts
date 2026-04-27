import express from 'express';
import pool from '../db.js';
import { emailService } from '../services/emailService.js';

const router = express.Router();

// Stats overview
router.get('/stats', async (req, res) => {
  try {
    const [[userCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM users');
    const [[hotelCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM hotels');
    const [[reservationCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM reservations');
    const [[reviewCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM avis');
    
    const [revRows]: any = await pool.execute(`
      SELECT SUM(c.prix * DATEDIFF(r.date_depart, r.date_arrivee)) as total
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      WHERE r.statut = 'confirmee'
    `);
    
    res.json({
      users: userCount.count,
      hotels: hotelCount.count,
      reservations: reservationCount.count,
      reviews: reviewCount.count,
      revenue: revRows[0].total || 0
    });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur stats', error: err.message });
  }
});

// Monthly stats
router.get('/monthly-stats', async (req, res) => {
  try {
    const isMySQL = (pool as any).type === 'mysql';
    const monthFunc = isMySQL 
      ? "DATE_FORMAT(r.date_arrivee, '%Y-%m')" 
      : "strftime('%Y-%m', r.date_arrivee)";

    const [rows]: any = await pool.execute(`
      SELECT 
        ${monthFunc} as month,
        COUNT(*) as bookings,
        SUM(c.prix * DATEDIFF(r.date_depart, r.date_arrivee)) as revenue
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      WHERE r.statut = 'confirmee'
      GROUP BY month
      ORDER BY month ASC
      LIMIT 12
    `);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur stats mensuelles', error: err.message });
  }
});

// Distribution stats
router.get('/distribution-stats', async (req, res) => {
  try {
    const [roleRows]: any = await pool.execute('SELECT role, COUNT(*) as count FROM users GROUP BY role');
    const [starRows]: any = await pool.execute('SELECT stars, COUNT(*) as count FROM hotels GROUP BY stars');
    res.json({
      roles: roleRows,
      stars: starRows
    });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur distribution', error: err.message });
  }
});

// User management
router.get('/users', async (req, res) => {
  try {
    const [rows]: any = await pool.execute('SELECT id, nom, prenom, email, role, phone, ifu, kyc_doc, kyc_doc_recto, kyc_doc_verso, verification_status FROM users');
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    await pool.execute('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    res.json({ message: 'Rôle mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.put('/users/:id/verify', async (req, res) => {
  try {
    const { status } = req.body;
    const [userRows]: any = await pool.execute('SELECT email, prenom, nom FROM users WHERE id = ?', [req.params.id]);
    
    if (userRows.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé' });

    await pool.execute('UPDATE users SET verification_status = ? WHERE id = ?', [status, req.params.id]);
    
    const user = userRows[0];
    const fullName = `${user.prenom} ${user.nom}`;
    
    if (status === 'verified') {
      await emailService.sendPartnerApproval(user.email, fullName);
    } else if (status === 'rejected') {
      await emailService.sendPartnerRejection(user.email, fullName);
    }

    res.json({ message: 'Statut mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

// All hotels for management
router.get('/hotels', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT h.*, 
             u.nom as gerant_nom, u.prenom as gerant_prenom, u.phone as gerant_phone,
             (SELECT COUNT(*) FROM chambres c WHERE c.hotel_id = h.id) as total_rooms,
             (SELECT AVG(a.note) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as avg_rating,
             (SELECT COUNT(*) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as total_reviews
      FROM hotels h
      JOIN users u ON h.gerant_id = u.id
      ORDER BY h.created_at DESC
    `);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.put('/hotels/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    await pool.execute('UPDATE hotels SET statut = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Statut mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

// All reservations for management
router.get('/reservations', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT r.*, 
             h.nom as hotel_nom, c.type as chambre_type,
             u.nom as client_nom, u.prenom as client_prenom, u.email as client_email
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      JOIN users u ON r.user_id = u.id
      ORDER BY r.created_at DESC
    `);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

// Financial / Payouts report
router.get('/payouts', async (req, res) => {
  try {
    const [[rateSetting]]: any = await pool.execute('SELECT value FROM settings WHERE `key` = "commission_rate"');
    const commissionRate = rateSetting ? parseFloat(rateSetting.value) : 0.15;

    const [rows]: any = await pool.execute(`
      SELECT h.id as hotel_id, h.nom as hotel_nom, 
             u.prenom as gerant_prenom, u.nom as gerant_nom, u.email as gerant_email,
             SUM(c.prix * DATEDIFF(r.date_depart, r.date_arrivee)) as total_revenue,
             COUNT(r.id) as total_bookings
      FROM hotels h
      JOIN users u ON h.gerant_id = u.id
      LEFT JOIN chambres c ON h.id = c.hotel_id
      LEFT JOIN reservations r ON c.id = r.chambre_id AND r.statut = 'confirmee'
      GROUP BY h.id
    `);

    const report = rows.map((row: any) => ({
      ...row,
      commission_due: (row.total_revenue || 0) * commissionRate,
      payable_to_manager: (row.total_revenue || 0) * (1 - commissionRate)
    }));

    res.json(report);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur payout', error: err.message });
  }
});

// Site Settings
router.get('/settings', async (req, res) => {
  try {
    const [rows]: any = await pool.execute('SELECT * FROM settings');
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur settings', error: err.message });
  }
});

router.put('/settings/:key', async (req, res) => {
  try {
    const { value } = req.body;
    await pool.execute('UPDATE settings SET value = ?, updated_at = NOW() WHERE `key` = ?', [value, req.params.key]);
    res.json({ message: 'Paramètre mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur settings update', error: err.message });
  }
});

// User personal stats
router.get('/users/:id/stats', async (req, res) => {
  try {
    const userId = req.params.id;
    const [[resCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM reservations WHERE user_id = ?', [userId]);
    const [[finishedCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM reservations WHERE user_id = ? AND statut = "terminee"', [userId]);
    const [[reviewCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM avis WHERE user_id = ?', [userId]);
    const [[favCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM favoris WHERE user_id = ?', [userId]);

    res.json({
      total_reservations: resCount.count,
      finished_stays: finishedCount.count,
      reviews_count: reviewCount.count,
      favorites_count: favCount.count
    });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur stats utilisateur', error: err.message });
  }
});

export default router;
