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

// Get User Notifications
router.get('/', authenticate, async (req: any, res) => {
  try {
    const [rows]: any = await pool.execute(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [req.userId]
    );

    const notifications = rows.map((n: any) => ({
      ...n,
      id: String(n.id),
      is_read: Boolean(n.is_read)
    }));

    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur notifications', error: err.message });
  }
});

// Mark as read
router.put('/:id/read', authenticate, async (req: any, res) => {
  try {
    await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur mark as read', error: err.message });
  }
});

// Mark all as read
router.put('/read-all', authenticate, async (req: any, res) => {
  try {
    await pool.execute(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
      [req.userId]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur mark all as read', error: err.message });
  }
});

export default router;
