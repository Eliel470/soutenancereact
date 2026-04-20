import express from 'express';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Import split routes
import authRoutes from './backend/routes/auth.js';
import hotelRoutes from './backend/routes/hotels.js';
import reservationRoutes from './backend/routes/reservations.js';
import reviewRoutes from './backend/routes/reviews.js';
import pool from './backend/db.js';
import { initDatabase } from './backend/initDb.js';

dotenv.config();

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

  // --- API ROUTES ---
  app.use('/api/auth', authRoutes);
  app.use('/api/hotels', hotelRoutes);
  app.use('/api/reservations', reservationRoutes);
  app.use('/api/reviews', reviewRoutes);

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
      res.status(500).json({ message: 'Erreur stats gérant', error: err.message });
    }
  });

  app.get('/api/manager/:id/hotels', async (req, res) => {
    try {
      const [rows]: any = await pool.execute(`
        SELECT h.*, 
               (SELECT COUNT(*) FROM chambres c WHERE c.hotel_id = h.id) as total_rooms,
               (SELECT AVG(a.note) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as avg_rating
        FROM hotels h 
        WHERE h.gerant_id = ?
      `, [req.params.id]);
      const hotels = rows.map((h: any) => ({ 
        ...h, 
        id: String(h.id), 
        gerant_id: String(h.gerant_id),
        total_rooms: Number(h.total_rooms || 0),
        avg_rating: h.avg_rating ? Number(h.avg_rating) : null
      }));
      res.json(hotels);
    } catch (err: any) {
      res.status(500).json({ message: 'Erreur', error: err.message });
    }
  });

  // Admin routes
  app.get('/api/admin/stats', async (req, res) => {
    try {
      const [[userCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM users');
      const [[hotelCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM hotels');
      const [[reservationCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM reservations');
      const [[reviewCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM avis');
      
      // Revenue estimation (from confirmed reservations)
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

  app.get('/api/admin/monthly-stats', async (req, res) => {
    try {
      const [rows]: any = await pool.execute(`
        SELECT 
          strftime('%Y-%m', r.date_arrivee) as month,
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

  app.get('/api/admin/distribution-stats', async (req, res) => {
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

  app.get('/api/admin/users', async (req, res) => {
    try {
      const [rows]: any = await pool.execute('SELECT id, nom, prenom, email, role, phone FROM users');
      const users = rows.map((u: any) => ({ ...u, id: String(u.id) }));
      res.json(users);
    } catch (err: any) {
      res.status(500).json({ message: 'Erreur', error: err.message });
    }
  });

  app.put('/api/admin/users/:id/role', async (req, res) => {
    try {
      const { role } = req.body;
      await pool.execute('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
      res.json({ message: 'Rôle mis à jour' });
    } catch (err: any) {
      res.status(500).json({ message: 'Erreur', error: err.message });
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
  
  // Custom API 404 handler (must be placed AFTER all API routes but BEFORE Vite)
  app.use('/api', (req, res) => {
    res.status(404).json({ message: `Route API non trouvée : ${req.method} ${req.originalUrl}` });
  });

  // Global Error Handler for API
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('SERVER ERROR:', err);
    if (res.headersSent) return next(err);
    
    res.status(err.status || 500).json({
      message: err.message || 'Une erreur interne est survenue',
      error: process.env.NODE_ENV === 'development' ? err : {}
    });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Serveur actif sur http://localhost:${PORT}`);
  });
}

startServer();
