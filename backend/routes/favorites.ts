import express from 'express';
import pool from '../db.js';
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

// Toggle Favorite (Add or Remove)
router.post('/toggle', authenticate, async (req: any, res) => {
  try {
    const { hotelId } = req.body;
    
    // Check if already favorite
    const [existing]: any = await pool.execute(
      'SELECT id FROM favoris WHERE user_id = ? AND hotel_id = ?',
      [req.userId, hotelId]
    );

    if (existing.length > 0) {
      // Remove from favorites
      await pool.execute(
        'DELETE FROM favoris WHERE user_id = ? AND hotel_id = ?',
        [req.userId, hotelId]
      );
      return res.json({ isFavorite: false, message: 'Retiré des favoris' });
    } else {
      // Add to favorites
      await pool.execute(
        'INSERT INTO favoris (user_id, hotel_id, created_at) VALUES (?, ?, NOW())',
        [req.userId, hotelId]
      );
      return res.json({ isFavorite: true, message: 'Ajouté aux favoris' });
    }
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur favoris', error: err.message });
  }
});

// Get User Favorites
router.get('/', authenticate, async (req: any, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT h.*, 
             (SELECT COUNT(*) FROM chambres c WHERE c.hotel_id = h.id) as total_rooms,
             (SELECT MIN(c3.prix) FROM chambres c3 WHERE c3.hotel_id = h.id) as starting_price,
             (SELECT AVG(a.note) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as avg_rating,
             (SELECT COUNT(*) FROM avis a2 JOIN chambres c2 ON a2.chambre_id = c2.id WHERE c2.hotel_id = h.id) as total_reviews
      FROM hotels h
      JOIN favoris f ON h.id = f.hotel_id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `, [req.userId]);

    const hotels = rows.map((h: any) => ({
      ...h,
      id: String(h.id),
      starting_price: Number(h.starting_price || 0),
      avg_rating: h.avg_rating ? Number(h.avg_rating) : null,
      total_reviews: Number(h.total_reviews || 0)
    }));

    res.json(hotels);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la récupération des favoris', error: err.message });
  }
});

// Check if specific hotel is favorite
router.get('/check/:hotelId', authenticate, async (req: any, res) => {
  try {
    const { hotelId } = req.params;
    const [rows]: any = await pool.execute(
      'SELECT id FROM favoris WHERE user_id = ? AND hotel_id = ?',
      [req.userId, hotelId]
    );

    res.json({ isFavorite: rows.length > 0 });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur check favoris', error: err.message });
  }
});

export default router;
