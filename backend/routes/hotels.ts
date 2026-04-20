import express from 'express';
import pool from '../db.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = express.Router();

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format invalide. Seuls JPEG, PNG et WEBP sont acceptés.'));
    }
  }
});

router.get('/', async (req, res) => {
  try {
    const { city, minPrice, maxPrice, checkin, checkout } = req.query;
    
    let query = `
      SELECT h.id, h.nom, h.adresse, h.latitude, h.longitude, h.image, h.description, h.stars, h.gerant_id, h.images, h.created_at, h.updated_at,
             MIN(c.prix) as starting_price, 
             COUNT(DISTINCT c.id) as total_rooms,
             (SELECT AVG(a.note) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as avg_rating,
             (SELECT COUNT(*) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as total_reviews
      FROM hotels h
      LEFT JOIN chambres c ON h.id = c.hotel_id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (city) {
      query += ` AND h.adresse LIKE ?`;
      params.push(`%${city}%`);
    }

    // Availability Filter
    if (checkin && checkout) {
      query += ` 
        AND c.id NOT IN (
          SELECT chambre_id FROM reservations 
          WHERE statut != 'annulee'
          AND (
            (date_arrivee < ? AND date_depart > ?)
          )
        )
      `;
      params.push(checkout, checkin);
    }

    query += ` GROUP BY h.id, h.nom, h.adresse, h.latitude, h.longitude, h.image, h.description, h.stars, h.gerant_id, h.images, h.created_at, h.updated_at`;

    // Price Filter (HAVING since starting_price is an aggregate)
    if (minPrice || maxPrice) {
      query += ` HAVING 1=1`;
      if (minPrice) {
        query += ` AND starting_price >= ?`;
        params.push(Number(minPrice));
      }
      if (maxPrice) {
        query += ` AND starting_price <= ?`;
        params.push(Number(maxPrice));
      }
    }

    const [rows]: any = await pool.execute(query, params);
    const hotels = rows.map((h: any) => ({ 
      ...h, 
      id: String(h.id), 
      gerant_id: String(h.gerant_id),
      starting_price: Number(h.starting_price),
      avg_rating: h.avg_rating ? Number(h.avg_rating) : null,
      total_reviews: Number(h.total_reviews),
      images: h.images ? JSON.parse(h.images) : []
    }));
    res.json(hotels);
  } catch (err: any) {
    console.error('Error fetching hotels:', err);
    res.status(500).json({ message: 'Erreur lors de la récupération des hôtels', error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT h.*, 
             (SELECT AVG(a.note) FROM avis a JOIN chambres c ON a.chambre_id = c.id WHERE c.hotel_id = h.id) as avg_rating,
             (SELECT COUNT(*) FROM avis a JOIN chambres c ON a.chambre_id = c.id WHERE c.hotel_id = h.id) as total_reviews
      FROM hotels h 
      WHERE h.id = ?
    `, [req.params.id]);
    
    if (rows.length === 0) return res.status(404).json({ message: 'Hôtel non trouvé' });
    const hotel = rows[0];
    hotel.id = String(hotel.id);
    hotel.gerant_id = String(hotel.gerant_id);
    hotel.avg_rating = hotel.avg_rating ? Number(hotel.avg_rating) : null;
    hotel.total_reviews = Number(hotel.total_reviews);
    hotel.images = hotel.images ? JSON.parse(hotel.images) : [];
    res.json(hotel);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.get('/:id/rooms', async (req, res) => {
  try {
    const { checkin, checkout } = req.query;
    
    let query = 'SELECT * FROM chambres WHERE hotel_id = ?';
    let params: any[] = [req.params.id];

    if (checkin && checkout) {
      // Logic: Select rooms that DO NOT have overlapping reservations
      query = `
        SELECT * FROM chambres 
        WHERE hotel_id = ? 
        AND id NOT IN (
          SELECT chambre_id FROM reservations 
          WHERE statut != 'annulee'
          AND (
            (date_arrivee < ? AND date_depart > ?)
          )
        )
      `;
      params = [req.params.id, checkout, checkin];
    }

    const [rows]: any = await pool.execute(query, params);
    const rooms = rows.map((r: any) => ({ ...r, id: String(r.id), hotel_id: String(r.hotel_id) }));
    res.json(rooms);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.post('/:id/rooms', upload.single('image'), async (req, res) => {
  try {
    const { numero, type, prix, capacite, description, statut } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await pool.execute(
      'INSERT INTO chambres (hotel_id, numero, type, prix, capacite, description, statut, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.params.id, numero, type, prix, capacite, description, statut || 'libre', imagePath]
    );
    res.status(201).json({ id: String((result as any).insertId) });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de l\'ajout de la chambre', error: err.message });
  }
});

router.put('/rooms/:roomId', upload.single('image'), async (req, res) => {
  try {
    const { numero, type, prix, capacite, description, statut } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
    
    let query = 'UPDATE chambres SET numero = ?, type = ?, prix = ?, capacite = ?, description = ?, statut = ?';
    let params = [numero, type, prix, capacite, description, statut];
    
    if (imagePath) {
      query += ', image = ?';
      params.push(imagePath);
    }
    
    query += ' WHERE id = ?';
    params.push(req.params.roomId);
    
    await pool.execute(query, params);
    res.json({ message: 'Chambre mise à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la modification', error: err.message });
  }
});

router.delete('/rooms/:roomId', async (req, res) => {
  try {
    await pool.execute('DELETE FROM chambres WHERE id = ?', [req.params.roomId]);
    res.json({ message: 'Chambre supprimée' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la suppression', error: err.message });
  }
});

router.post('/', upload.array('images', 5), async (req, res) => {
  try {
    const { nom, adresse, latitude, longitude, description, gerant_id, stars } = req.body;
    const files = req.files as Express.Multer.File[];
    const imagePaths = files ? files.map(f => `/uploads/${f.filename}`) : [];
    
    // Main image is the first one, or null
    const mainImage = imagePaths.length > 0 ? imagePaths[0] : null;
    const secondaryImages = imagePaths.length > 1 ? imagePaths.slice(1) : [];

    const [result] = await pool.execute(
      'INSERT INTO hotels (nom, adresse, latitude, longitude, description, stars, gerant_id, image, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
      [nom, adresse, latitude, longitude, description, stars || 3, gerant_id, mainImage, JSON.stringify(secondaryImages)]
    );
    res.status(201).json({ id: String((result as any).insertId) });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur', error: err.message });
  }
});

router.put('/:id', upload.array('images', 5), async (req, res) => {
  try {
    const { nom, adresse, latitude, longitude, description, stars, existingImages } = req.body;
    const files = req.files as Express.Multer.File[];
    
    let currentSecondaryImages = [];
    try {
      currentSecondaryImages = existingImages ? JSON.parse(existingImages) : [];
    } catch (e) {
      currentSecondaryImages = [];
    }

    const newImagePaths = files ? files.map(f => `/uploads/${f.filename}`) : [];
    
    // If new images are uploaded, they are added to the list
    // This is a simple implementation. In a real app we might want to distinguish main vs others.
    // For now, let's say the first new image becomes the main image IF no main image exists, 
    // or we just update the fields.
    
    let query = 'UPDATE hotels SET nom = ?, adresse = ?, latitude = ?, longitude = ?, description = ?, stars = ?';
    let params: any[] = [nom, adresse, latitude, longitude, description, stars];
    
    if (newImagePaths.length > 0) {
      // Set the first new image as the main image
      query += ', image = ?';
      params.push(newImagePaths[0]);
      
      // The rest are secondary
      const updatedSecondary = [...currentSecondaryImages, ...newImagePaths.slice(1)];
      query += ', images = ?';
      params.push(JSON.stringify(updatedSecondary));
    } else if (existingImages) {
      // Just update secondary images if list changed (e.g. deletion, though not implemented yet)
      query += ', images = ?';
      params.push(existingImages);
    }
    
    query += ' WHERE id = ?';
    params.push(req.params.id);
    
    await pool.execute(query, params);
    res.json({ message: 'Hôtel mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la modification', error: err.message });
  }
});

export default router;
