import express from 'express';
import dotenv from 'dotenv';
dotenv.config();

import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// Import split routes
import authRoutes from './backend/routes/auth.js';
import hotelRoutes from './backend/routes/hotels.js';
import reservationRoutes from './backend/routes/reservations.js';
import reviewRoutes from './backend/routes/reviews.js';
import paymentRoutes from './backend/routes/payment.js';
import yieldRoutes from './backend/routes/yield.js';
import managerRoutes from './backend/routes/manager.js';
import adminRoutes from './backend/routes/admin.js';
import favoriteRoutes from './backend/routes/favorites.js';
import notificationRoutes from './backend/routes/notifications.js';
import pool from './backend/db.js';
import { initDatabase } from './backend/initDb.js';
import { emailService } from './backend/services/emailService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use(cors());
  app.use(cookieParser());

  // Serve uploaded files
  const uploadsPath = path.join(__dirname, 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  // Initialize Database
  await initDatabase();

  // Logging middleware for debugging API calls
  app.use('/api', (req, res, next) => {
    const originalJson = res.json;
    res.json = function(data) {
      if (res.statusCode === 401 || res.statusCode === 404) {
        console.warn(`[DEBUG API] ${req.method} ${req.url} returned ${res.statusCode}:`, data);
      }
      return originalJson.call(this, data);
    };
    console.log(`[API] ${req.method} ${req.url}`);
    next();
  });

  // --- API ROUTES ---
  app.get('/api/ping', (req, res) => {
    res.json({ message: 'pong', time: new Date().toISOString() });
  });

  if (!paymentRoutes) {
    console.error('FATAL: paymentRoutes is undefined! Check imports.');
  } else {
    console.log('paymentRoutes successfully loaded.');
  }

  app.use('/api/pay', paymentRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/hotels', hotelRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/yield', yieldRoutes);
  app.use('/api/manager', managerRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/favorites', favoriteRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.get('/api/debug-routes', (req, res) => {
    res.json({ 
      version: '1.4.0',
      message: 'Server is alive', 
      routes: ['auth', 'hotels', 'reservations', 'reviews', 'pay', 'admin'] 
    });
  });

  // Special manager routes (can move later too)
  app.get('/api/manager/:id/stats', async (req, res) => {
    try {
      const [[hotelCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM hotels WHERE gerant_id = ?', [req.params.id]);
      
      const [resRows]: any = await pool.execute(`
        SELECT COUNT(*) as count, 
               COUNT(CASE WHEN r.statut = 'en_attente' THEN 1 END) as pending,
               SUM(CASE WHEN r.statut = 'confirmee' THEN c.prix * DATEDIFF(r.date_depart, r.date_arrivee) ELSE 0 END) as revenue
        FROM reservations r
        JOIN chambres c ON r.chambre_id = c.id
        JOIN hotels h ON c.hotel_id = h.id
        WHERE h.gerant_id = ?
      `, [req.params.id]);

      res.json({
        hotels: hotelCount.count,
        reservations: resRows[0].count,
        pending: resRows[0].pending,
        revenue: resRows[0].revenue || 0
      });
    } catch (err: any) {
      res.status(500).json({ message: 'Erreur lors de la récupération des statistiques gérant', error: err.message });
    }
  });

  app.get('/api/manager/:id/hotels', async (req, res) => {
    try {
      const [rows]: any = await pool.execute(`
        SELECT h.*, 
               (SELECT COUNT(*) FROM chambres c WHERE c.hotel_id = h.id) as total_rooms,
               (SELECT MIN(c3.prix) FROM chambres c3 WHERE c3.hotel_id = h.id) as min_price,
               (SELECT AVG(a.note) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as avg_rating
        FROM hotels h 
        WHERE h.gerant_id = ?
      `, [req.params.id]);
      const hotels = rows.map((h: any) => ({ 
        ...h, 
        id: String(h.id), 
        gerant_id: String(h.gerant_id),
        total_rooms: Number(h.total_rooms || 0),
        min_price: h.min_price ? Number(h.min_price) : null,
        avg_rating: h.avg_rating ? Number(h.avg_rating) : null
      }));
      res.json(hotels);
    } catch (err: any) {
      res.status(500).json({ message: 'Erreur lors de la récupération des hôtels du gérant', error: err.message });
    }
  });

  app.get('/api/users/:id/stats', async (req, res) => {
    try {
      const [rows]: any = await pool.execute(`
        SELECT COUNT(*) as total_reservations,
               SUM(CASE WHEN statut = 'confirmee' AND date_depart < CURRENT_TIMESTAMP THEN 1 ELSE 0 END) as finished_stays,
               SUM(CASE WHEN statut = 'confirmee' THEN 1 ELSE 0 END) as confirmed_stays
        FROM reservations
        WHERE user_id = ?
      `, [req.params.id]);

      const [nightsRows]: any = await pool.execute(`
        SELECT SUM(DATEDIFF(date_depart, date_arrivee)) as total_nights
        FROM reservations
        WHERE user_id = ? AND statut = 'confirmee'
      `, [req.params.id]);

      res.json({
        total_reservations: rows[0].total_reservations || 0,
        finished_stays: rows[0].finished_stays || 0,
        confirmed_stays: rows[0].confirmed_stays || 0,
        total_nights: Math.ceil(nightsRows[0].total_nights || 0)
      });
    } catch (err: any) {
      res.status(500).json({ message: 'Erreur stats utilisateur', error: err.message });
    }
  });

  // --- ERROR HANDLING & 404 FOR API ---
  
  // Global Error Handler for API
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('SERVER ERROR:', err);
    if (res.headersSent) return next(err);
    
    res.status(err.status || 500).json({
      message: err.message || 'Une erreur interne est survenue',
      error: process.env.NODE_ENV === 'development' ? err : {}
    });
  });

  // --- SPA & VITE MIDDLEWARE ---
  // In the AI Studio environment, using the Vite middleware is the most reliable way 
  // to ensure the application is reachable via the Shared App URL.
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Serveur HôteEase prêt sur le port ${PORT}`);
  });
}

startServer();
