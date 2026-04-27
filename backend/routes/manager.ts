import express from 'express';
import pool from '../db.js';
import { generateSmartResponse } from '../services/geminiService.js';
import jwt from 'jsonwebtoken';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

// Middleware to verify token
const authenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token invalide' });
  }
};

// Get manager's hotels
router.get('/:id/hotels', authenticate, async (req, res) => {
  try {
    const [rows]: any = await pool.execute('SELECT * FROM hotels WHERE gerant_id = ?', [req.params.id]);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur récupération hôtels', error: err.message });
  }
});

// Update AI Config for a hotel
router.put('/hotels/:hotelId/ai-config', authenticate, async (req: any, res) => {
  try {
    const { instructions_ia } = req.body;
    await pool.execute('UPDATE hotels SET instructions_ia = ?, updated_at = NOW() WHERE id = ?', [instructions_ia, req.params.hotelId]);
    res.json({ message: 'Configuration IA mise à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur mise à jour IA', error: err.message });
  }
});

// AI Smart Reply Generation
router.post('/messages/ai-reply', authenticate, async (req: any, res) => {
  try {
    const { guestMessage, hotelId } = req.body;
    
    // Fetch hotel context
    const [hotelRows]: any = await pool.execute('SELECT nom, description, adresse, ville, stars, instructions_ia FROM hotels WHERE id = ?', [hotelId]);
    if (hotelRows.length === 0) return res.status(404).json({ message: 'Hôtel non trouvé' });
    
    const hotel = hotelRows[0];
    const hotelContext = `Nom: ${hotel.nom}, Description: ${hotel.description}, Localisation: ${hotel.ville}, ${hotel.adresse}, Étoiles: ${hotel.stars}`;
    const managerInstructions = hotel.instructions_ia || "Réponds cordialement aux clients.";

    const aiResponse = await generateSmartResponse(guestMessage, hotelContext, managerInstructions);
    res.json({ aiResponse });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur génération IA', error: err.message });
  }
});

// Get Messages for a hotel
router.get('/messages/:hotelId', authenticate, async (req: any, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT m.*, u.prenom, u.nom, u.email as sender_email
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.hotel_id = ?
      ORDER BY m.created_at DESC
    `, [req.params.hotelId]);
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur messages', error: err.message });
  }
});

// Send Message
router.post('/messages', authenticate, async (req: any, res) => {
  try {
    const { receiver_id, hotel_id, content } = req.body;
    const sender_id = req.userId;
    await pool.execute(`
      INSERT INTO messages (sender_id, receiver_id, hotel_id, content, created_at)
      VALUES (?, ?, ?, ?, NOW())
    `, [sender_id, receiver_id, hotel_id, content]);
    res.json({ message: 'Message envoyé' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur envoi message', error: err.message });
  }
});

// Advanced Analytics for a manager
router.get('/:id/analytics', authenticate, async (req: any, res) => {
  try {
    const managerId = req.params.id;
    const isMySQL = (pool as any).type === 'mysql';
    
    // 1. Occupancy Rate (by hotel)
    const [occupancyRows]: any = await pool.execute(`
      SELECT h.nom, 
             COUNT(DISTINCT c.id) as total_rooms,
             (SELECT COUNT(*) FROM reservations r 
              WHERE r.chambre_id IN (SELECT id FROM chambres WHERE hotel_id = h.id)
              AND r.statut = 'confirmee'
              AND r.date_arrivee <= CURRENT_DATE 
              AND r.date_depart >= CURRENT_DATE) as occupied_rooms
      FROM hotels h
      LEFT JOIN chambres c ON h.id = c.hotel_id
      WHERE h.gerant_id = ?
      GROUP BY h.id, h.nom
    `, [managerId]);

    // 2. Revenue by Month (last 6 months)
    const monthFunc = isMySQL 
      ? "DATE_FORMAT(r.date_arrivee, '%Y-%m')" 
      : "strftime('%Y-%m', r.date_arrivee)";

    const [revenueRows]: any = await pool.execute(`
      SELECT ${monthFunc} as month,
             SUM(p.montant) as revenue,
             COUNT(DISTINCT r.id) as booking_count
      FROM paiements p
      JOIN reservations r ON p.reservation_id = r.id
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      WHERE h.gerant_id = ? AND p.statut = 'paye'
      GROUP BY month
      ORDER BY month DESC
      LIMIT 6
    `, [managerId]);

    // 3. Most booked room types
    const [typeRows]: any = await pool.execute(`
      SELECT c.type, COUNT(*) as count
      FROM reservations r
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      WHERE h.gerant_id = ?
      GROUP BY c.type
      ORDER BY count DESC
    `, [managerId]);

    res.json({
      occupancy: occupancyRows,
      revenueHistory: revenueRows,
      topTypes: typeRows
    });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la génération des analyses', error: err.message });
  }
});

export default router;
