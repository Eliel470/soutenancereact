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
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { 
    fileSize: 20 * 1024 * 1024, // 20MB
    fieldSize: 10 * 1024 * 1024, // 10MB for text fields
  }
});

// Helper for error handling with Multer
const anyUpload = upload.any();

// Add ville column if it doesn't exist
const initializeSchema = async () => {
  try {
    const [columns]: any = await pool.execute('SHOW COLUMNS FROM hotels LIKE "ville"');
    if (columns.length === 0) {
      console.log('Adding "ville" column to hotels table...');
      await pool.execute('ALTER TABLE hotels ADD COLUMN ville VARCHAR(255) AFTER adresse');
    }
    
    const [statusCol]: any = await pool.execute('SHOW COLUMNS FROM hotels LIKE "statut"');
    if (statusCol.length === 0) {
      console.log('Adding "statut" column to hotels table...');
      await pool.execute('ALTER TABLE hotels ADD COLUMN statut ENUM("en_attente", "approuve", "suspendu") DEFAULT "approuve"');
      // Set existing hotels to 'approuve'
      await pool.execute('UPDATE hotels SET statut = "approuve"');
    }
  } catch (err) {
    console.error('Error updating schema:', err);
  }
};
initializeSchema();

router.get('/', async (req, res) => {
  try {
    const { city, minPrice, maxPrice, checkin, checkout, roomType } = req.query;
    
    let query = `
      SELECT h.id, h.nom, h.adresse, h.ville, h.latitude, h.longitude, h.image, h.description, h.stars, h.gerant_id, h.images, h.created_at, h.updated_at,
             u.nom as gerant_nom, u.prenom as gerant_prenom, u.phone as gerant_phone,
             MIN(c.prix) as starting_price, 
             COUNT(DISTINCT c.id) as total_rooms,
             (SELECT AVG(a.note) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as avg_rating,
             (SELECT COUNT(*) FROM avis a JOIN chambres c2 ON a.chambre_id = c2.id WHERE c2.hotel_id = h.id) as total_reviews
      FROM hotels h
      INNER JOIN chambres c ON h.id = c.hotel_id
      INNER JOIN users u ON h.gerant_id = u.id
      WHERE h.statut = 'approuve'
    `;
    const params: any[] = [];

    if (city) {
      query += ` AND (h.ville = ? OR h.adresse LIKE ?)`;
      params.push(city, `%${city}%`);
    }

    if (roomType) {
      query += ` AND c.type = ?`;
      params.push(roomType);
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
        AND c.statut = 'libre'
      `;
      params.push(checkout, checkin);
    } else {
      // If no dates provided, still only show rooms that are technically 'libre'
      query += ` AND c.statut = 'libre'`;
    }

    query += ` GROUP BY h.id, h.nom, h.adresse, h.latitude, h.longitude, h.image, h.description, h.stars, h.gerant_id, h.images, h.created_at, h.updated_at, u.nom, u.prenom, u.phone`;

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
    res.status(500).json({ message: 'Erreur lors de la récupération du détail de l\'hôtel', error: err.message });
  }
});

router.get('/:id/rooms', async (req, res) => {
  try {
    const { checkin, checkout, all } = req.query;
    
    let query = 'SELECT * FROM chambres WHERE hotel_id = ?';
    let params: any[] = [req.params.id];

    if (checkin && checkout) {
      // Logic: Select rooms that DO NOT have overlapping reservations
      query = `
        SELECT * FROM chambres 
        WHERE hotel_id = ? 
        AND statut = 'libre'
        AND id NOT IN (
          SELECT chambre_id FROM reservations 
          WHERE statut != 'annulee'
          AND (
            (date_arrivee < ? AND date_depart > ?)
          )
        )
      `;
      params = [req.params.id, checkout, checkin];
    } else if (all !== 'true') {
      // By default for public listings, only show libre
      // But we'll let the manager pass all=true
      query += " AND statut = 'libre'";
    }

    const [rows]: any = await pool.execute(query, params);
    
    // YIELD MANAGEMENT LOGIC: Update prices if checkin/checkout provided
    const rooms = await Promise.all(rows.map(async (r: any) => {
      let currentPrix = Number(r.prix);
      
      if (checkin && checkout) {
        // Fetch special prices for this room that overlap with the stay
        const [specialPrices]: any = await pool.execute(
          'SELECT prix_nuit FROM tarifs_speciaux WHERE chambre_id = ? AND date_debut <= ? AND date_fin >= ? ORDER BY priorite DESC, prix_nuit DESC LIMIT 1',
          [r.id, checkin, checkin] // For now, we use the price of the first day for simplicity in the list
        );
        
        if (specialPrices.length > 0) {
          currentPrix = Number(specialPrices[0].prix_nuit);
        }
      }

      return { 
        ...r, 
        id: String(r.id), 
        hotel_id: String(r.hotel_id),
        prix: currentPrix, // Adjusted price
        original_prix: Number(r.prix),
        is_special_price: currentPrix !== Number(r.prix),
        images: r.images ? JSON.parse(r.images) : []
      };
    }));
    
    res.json(rooms);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la récupération des chambres', error: err.message });
  }
});

router.post('/:id/rooms', anyUpload, async (req, res) => {
  try {
    console.log(`POST /api/hotels/${req.params.id}/rooms - Body fields:`, Object.keys(req.body));
    const { numero, type, prix, capacite, description, statut } = req.body;
    const files = req.files as Express.Multer.File[];
    if (files) console.log('Files received:', files.map(f => `${f.fieldname}: ${f.filename}`));
    
    // Use the files received from the field 'room_photos'
    const imagePaths = files ? files.filter(f => f.fieldname === 'room_photos').map(f => `/uploads/${f.filename}`) : [];
    
    const mainImage = imagePaths.length > 0 ? imagePaths[0] : null;
    const secondaryImages = imagePaths.length > 1 ? JSON.stringify(imagePaths.slice(1)) : null;

    // Check for duplicate room number in this hotel
    const [existing]: any = await pool.execute('SELECT id FROM chambres WHERE hotel_id = ? AND numero = ?', [req.params.id, numero]);
    if (existing && existing.length > 0) {
      return res.status(400).json({ message: `Une chambre avec le numéro ${numero} existe déjà dans cet hôtel.` });
    }

    const [result] = await pool.execute(
      'INSERT INTO chambres (hotel_id, numero, type, prix, capacite, description, statut, image, images, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
      [req.params.id, numero, type, prix, capacite, description, statut || 'libre', mainImage, secondaryImages]
    );
    res.status(201).json({ id: String((result as any).insertId) });
  } catch (err: any) {
    console.error('Error adding room:', err);
    res.status(500).json({ 
      message: 'Erreur lors de l\'ajout de la chambre', 
      error: err.message,
      detail: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

router.put('/rooms/:roomId', anyUpload, async (req, res) => {
  try {
    console.log(`PUT /api/hotels/rooms/${req.params.roomId} - Body fields:`, Object.keys(req.body));
    const { numero, type, prix, capacite, description, statut, existingMainImage, existingImages } = req.body;
    const files = req.files as Express.Multer.File[];
    if (files) console.log('Files received:', files.map(f => `${f.fieldname}: ${f.filename}`));
    
    // Use files from 'room_photos'
    const newImagePaths = files ? files.filter(f => f.fieldname === 'room_photos').map(f => `/uploads/${f.filename}`) : [];
    
    let currentSecondaryImages = [];
    try {
      currentSecondaryImages = existingImages ? JSON.parse(existingImages) : [];
    } catch (e) {
      currentSecondaryImages = [];
    }

    let query = 'UPDATE chambres SET numero = ?, type = ?, prix = ?, capacite = ?, description = ?, statut = ?';
    let params: any[] = [numero, type, prix, capacite, description, statut];
    
    // Logic for Main Image
    let finalMainImage = existingMainImage || null;
    if (!finalMainImage && newImagePaths.length > 0) {
      finalMainImage = newImagePaths.shift();
    }
    
    if (finalMainImage !== undefined) {
      query += ', image = ?';
      params.push(finalMainImage);
    }

    // Logic for Secondary Images
    const finalSecondaryImages = [...currentSecondaryImages, ...newImagePaths];
    query += ', images = ?';
    params.push(JSON.stringify(finalSecondaryImages));
    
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

router.post('/', anyUpload, async (req, res) => {
  try {
    const { nom, adresse, ville, latitude, longitude, description, gerant_id, stars } = req.body;
    
    // Explicitly check required fields
    if (!nom || !adresse || !gerant_id) {
      return res.status(400).json({ message: 'Nom, adresse et gérant_id sont requis' });
    }

    // --- Verification Check ---
    const [userRows]: any = await pool.execute('SELECT verification_status FROM users WHERE id = ?', [gerant_id]);
    if (userRows.length === 0 || userRows[0].verification_status !== 'verified') {
      return res.status(403).json({ 
        message: 'Votre compte n\'est pas encore validé par l\'administrateur. Vous ne pouvez pas encore publier d\'hôtel.' 
      });
    }

    const files = req.files as Express.Multer.File[];
    console.log('Hotel creation files:', files?.map(f => f.fieldname));
    
    const imagePaths = files ? files.filter(f => f.fieldname === 'room_photos').map(f => `/uploads/${f.filename}`) : [];
    
    // Main image is the first one, or null
    const mainImage = imagePaths.length > 0 ? imagePaths[0] : null;
    const secondaryImages = imagePaths.length > 1 ? imagePaths.slice(1) : [];

    const [result] = await pool.execute(
      'INSERT INTO hotels (nom, adresse, ville, latitude, longitude, description, stars, gerant_id, image, images, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
      [
        nom, 
        adresse, 
        ville || '',
        parseFloat(latitude) || 6.365, 
        parseFloat(longitude) || 2.418, 
        description || '', 
        parseInt(stars) || 3, 
        gerant_id, 
        mainImage, 
        JSON.stringify(secondaryImages)
      ]
    );
    res.status(201).json({ id: String((result as any).insertId) });
  } catch (err: any) {
    console.error('SERVER ERROR (POST /hotels):', err);
    res.status(500).json({ 
      message: `Erreur lors de la création de l'hôtel : ${err.message}`, 
      error: err.message 
    });
  }
});

router.put('/:id', anyUpload, async (req, res) => {
  try {
    const { nom, adresse, ville, latitude, longitude, description, stars, existingMainImage, existingImages } = req.body;
    const files = req.files as Express.Multer.File[];
    
    let currentSecondaryImages = [];
    try {
      currentSecondaryImages = existingImages ? JSON.parse(existingImages) : [];
    } catch (e) {
      currentSecondaryImages = [];
    }

    const newImagePaths = files ? files.filter(f => f.fieldname === 'room_photos').map(f => `/uploads/${f.filename}`) : [];
    
    let query = 'UPDATE hotels SET nom = ?, adresse = ?, ville = ?, latitude = ?, longitude = ?, description = ?, stars = ?';
    let params: any[] = [nom, adresse, ville, latitude, longitude, description, stars];
    
    // Logic for Main Image
    let finalMainImage = existingMainImage || null;
    if (!finalMainImage && newImagePaths.length > 0) {
      finalMainImage = newImagePaths.shift(); // Take the first new image as main if no existing one is kept
    }
    
    if (finalMainImage !== undefined) {
      query += ', image = ?';
      params.push(finalMainImage);
    }

    // Logic for Secondary Images (Gallery)
    const finalSecondaryImages = [...currentSecondaryImages, ...newImagePaths];
    query += ', images = ?';
    params.push(JSON.stringify(finalSecondaryImages));
    
    query += ' WHERE id = ?';
    params.push(req.params.id);
    
    await pool.execute(query, params);
    res.json({ message: 'Hôtel mis à jour' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la modification', error: err.message });
  }
});

// Multer error handler for this router
router.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    console.error('MULTER ERROR:', err);
    return res.status(400).json({ 
      message: `Erreur de fichier : ${err.message} (Champ: ${err.field || 'inconnu'})`,
      field: err.field,
      code: err.code
    });
  }
  if (err) {
    console.error('ROUTER ERROR:', err);
    return res.status(400).json({ message: err.message });
  }
  next();
});

export default router;
