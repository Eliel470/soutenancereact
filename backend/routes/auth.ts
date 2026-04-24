import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import crypto from 'crypto';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { emailService } from '../services/emailService.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';

// Multer Storage Configuration for Auth (KYC)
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
    cb(null, 'kyc-' + uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Email Transporter (Lazy Load) - REMOVED, use utility instead

// Auth: Forgot Password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const [users]: any = await pool.execute('SELECT id, nom FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      return res.json({ message: 'Si un compte existe pour cet email, un lien de réinitialisation sera envoyé.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    
    await pool.execute('DELETE FROM password_reset_tokens WHERE email = ?', [email]);
    await pool.execute(
      'INSERT INTO password_reset_tokens (email, token, created_at) VALUES (?, ?, NOW())',
      [email, token]
    );

    const resetLink = `${process.env.VITE_APP_URL || 'http://localhost:3000'}/reset-password?token=${token}&email=${email}`;

    // Send Email using utility
    await emailService.sendEmail({
      to: email,
      subject: 'Réinitialisation de votre mot de passe - HôteEase',
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #4f46e5;">Bonjour ${users[0].nom},</h2>
          <p>Vous avez demandé la réinitialisation de votre mot de passe pour votre compte HôteEase.</p>
          <p>Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe :</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Réinitialiser mon mot de passe</a>
          </div>
          <p style="color: #666; font-size: 12px;">Si vous n'avez pas demandé ce changement, vous pouvez ignorer cet email en toute sécurité.</p>
          <p style="color: #666; font-size: 12px;">Le lien expirera dans 1 heure.</p>
        </div>
      `
    });

    res.json({ message: 'Si un compte existe pour cet email, un lien de réinitialisation sera envoyé.' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur forgot-password', error: err.message });
  }
});

// Auth: Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, token, newPassword } = req.body;
    
    // Verify token
    const [rows]: any = await pool.execute(
      'SELECT * FROM password_reset_tokens WHERE email = ? AND token = ?',
      [email, token]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: 'Lien invalide ou expiré' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    // Update user
    await pool.execute('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email]);
    
    // Delete token
    await pool.execute('DELETE FROM password_reset_tokens WHERE email = ?', [email]);

    res.json({ message: 'Mot de passe réinitialisé avec succès' });
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur reset-password', error: err.message });
  }
});

// Auth: Register
router.post('/register', upload.fields([
  { name: 'kyc_doc_recto', maxCount: 1 },
  { name: 'kyc_doc_verso', maxCount: 1 }
]), async (req, res) => {
  try {
    const { nom, prenom, email, password, role, phone, ifu } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    
    const kycDocRecto = files['kyc_doc_recto'] ? `/uploads/${files['kyc_doc_recto'][0].filename}` : null;
    const kycDocVerso = files['kyc_doc_verso'] ? `/uploads/${files['kyc_doc_verso'][0].filename}` : null;
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Gérants start as pending, others as verified (for simplicity)
    const verificationStatus = role === 'gerant' ? 'pending' : 'verified';

    const [result] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, phone, ifu, kyc_doc_recto, kyc_doc_verso, verification_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
      [nom, prenom, email, hashedPassword, role || 'client', phone || null, ifu || null, kycDocRecto, kycDocVerso, verificationStatus]
    );

    // Send welcome email
    try {
      await emailService.sendWelcomeEmail(email, `${prenom} ${nom}`);
    } catch (err) {
      console.error('Failed to send welcome email:', err);
    }
    
    res.status(201).json({ 
      message: 'Compte créé avec succès', 
      id: String((result as any).insertId) 
    });
  } catch (err: any) {
    console.error('Registration Error:', err);
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Cet email est déjà utilisé' });
    }
    res.status(500).json({ message: 'Erreur lors de l\'inscription', error: err.message });
  }
});

// Auth: Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows]: any = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    
    if (!valid) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect' });
    }

    const token = jwt.sign({ id: String(user.id), email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    const { password: _, ...userWithoutPassword } = user;
    
    // Ensure ID is string
    userWithoutPassword.id = String(userWithoutPassword.id);
    
    res.json({ user: userWithoutPassword, token });
  } catch (err: any) {
    console.error('Login Error:', err);
    res.status(500).json({ message: 'Erreur lors de la connexion', error: err.message });
  }
});

// Get Profile
router.get('/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const [rows]: any = await pool.execute('SELECT id, nom, prenom, email, role, phone, ifu, kyc_doc, kyc_doc_recto, kyc_doc_verso, verification_status FROM users WHERE id = ?', [decoded.id]);
    
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    const user = rows[0];
    user.id = String(user.id);
    res.json(user);
  } catch (err) {
    console.error('Profile Error:', err);
    res.status(401).json({ message: 'Token invalide' });
  }
});

// Update Profile
router.put('/profile', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const { nom, prenom, email, phone } = req.body;
    
    // Check if email is already taken by ANOTHER user
    const [existing]: any = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email, decoded.id]);
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé par un autre compte.' });
    }

    await pool.execute(
      'UPDATE users SET nom = ?, prenom = ?, email = ?, phone = ? WHERE id = ?',
      [nom, prenom, email, phone || null, decoded.id]
    );
    
    res.json({ message: 'Profil mis à jour avec succès' });
  } catch (err: any) {
    console.error('Update Profile Error:', err);
    res.status(500).json({ 
      message: 'Erreur lors de la mise à jour du profil', 
      error: err.message 
    });
  }
});

// Update Password
router.put('/password', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Non autorisé' });

  try {
    const decoded: any = jwt.verify(token, JWT_SECRET);
    const { currentPassword, newPassword } = req.body;
    
    // Check current password
    const [rows]: any = await pool.execute('SELECT password FROM users WHERE id = ?', [decoded.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur non trouvé' });
    
    const valid = await bcrypt.compare(currentPassword, rows[0].password);
    if (!valid) return res.status(400).json({ message: 'Mot de passe actuel incorrect' });
    
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await pool.execute('UPDATE users SET password = ? WHERE id = ?', [hashedNewPassword, decoded.id]);
    
    res.json({ message: 'Mot de passe mis à jour' });
  } catch (err: any) {
    console.error('Update Password Error:', err);
    res.status(500).json({ message: 'Erreur lors de la mise à jour du mot de passe' });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const [rows]: any = await pool.execute('SELECT nom, prenom FROM users WHERE email = ?', [email]);
    
    if (rows.length === 0) {
      // Don't reveal if email exists for security, but we'll return success anyway
      return res.json({ message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.' });
    }

    const user = rows[0];
    const token = crypto.randomBytes(32).toString('hex');
    
    // Store token in password_reset_tokens table
    await pool.execute('REPLACE INTO password_reset_tokens (email, token, created_at) VALUES (?, ?, NOW())', [email, token]);

    // Send email
    try {
      await emailService.sendPasswordResetEmail(email, `${user.prenom} ${user.nom}`, token);
    } catch (emailErr) {
      console.error('Failed to send reset email:', emailErr);
    }

    res.json({ message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.' });
  } catch (err: any) {
    console.error('Forgot Password Error:', err);
    res.status(500).json({ message: 'Erreur lors de la demande de réinitialisation' });
  }
});

// Reset Password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    
    const [rows]: any = await pool.execute('SELECT email FROM password_reset_tokens WHERE token = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)', [token]);
    
    if (rows.length === 0) {
      return res.status(400).json({ message: 'Lien invalide ou expiré.' });
    }

    const email = rows[0].email;
    const hashedPassword = await bcrypt.hash(password, 10);
    
    await pool.execute('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email]);
    await pool.execute('DELETE FROM password_reset_tokens WHERE email = ?', [email]);

    res.json({ message: 'Mot de passe réinitialisé avec succès.' });
  } catch (err: any) {
    console.error('Reset Password Error:', err);
    res.status(500).json({ message: 'Erreur lors de la réinitialisation du mot de passe' });
  }
});

export default router;
