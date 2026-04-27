import express from 'express';
import Stripe from 'stripe';
import pool from '../db.js';
import crypto from 'crypto';
import { emailService } from '../services/emailService.js';
import { fedaPayService } from '../services/fedaPayService.js';

const router = express.Router();

console.log('Payment router module loaded and initializing routes...');

router.get('/test', (req, res) => {
  res.json({ message: 'Payment router is working' });
});

// Helper for Paystack verification
async function verifyPaystackTransaction(reference: string) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) throw new Error('PAYSTACK_SECRET_KEY is required');

  const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
    headers: {
      Authorization: `Bearer ${secretKey}`,
    },
  });

  const data = await response.json();
  return data.status === true && data.data.status === 'success';
}

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      // In development/preview, we can return a mock or just throw.
      // The platform will prompt the user for the key.
      throw new Error('STRIPE_SECRET_KEY environment variable is required');
    }
    stripeClient = new Stripe(key, {
      apiVersion: '2025-01-27' as any,
    });
  }
  return stripeClient;
}

router.post('/create-payment-intent', async (req, res) => {
  try {
    const { amount, currency = 'xof', reservationData } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Montant invalide' });
    }

    const stripe = getStripe();
    
    // XOF is a zero-decimal currency in Stripe
    const stripeAmount = currency.toLowerCase() === 'xof' ? Math.round(amount) : Math.round(amount * 100);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: stripeAmount,
      currency,
      metadata: {
        reservationData: JSON.stringify(reservationData)
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (err: any) {
    console.error('Stripe Payment Intent Error:', err);
    res.status(500).json({ message: 'Erreur lors de la création de l\'intention de paiement', error: err.message });
  }
});

// FedaPay: Create Transaction
router.post('/fedapay-create', async (req, res) => {
  console.log('INITIATING FEDAPAY TRANSACTION - ROUTE REACHED');
  try {
    const { amount, userDetails, reservationData, mode } = req.body;
    
    // Look up hotel's FedaPay account for marketplace routing
    const [hotelRows]: any = await pool.execute(`
      SELECT h.fedapay_account_id, h.nom
      FROM hotels h
      JOIN chambres c ON c.hotel_id = h.id
      WHERE c.id = ?
    `, [reservationData.chambre_id]);

    const fedapayAccountId = hotelRows.length > 0 ? hotelRows[0].fedapay_account_id : null;
    
    const transaction = await fedaPayService.createTransaction({
      amount,
      description: `Réservation ${hotelRows[0]?.nom || ''} - chambre ${reservationData.chambre_id}`,
      mode,
      account: fedapayAccountId, // Pass account ID for direct marketplace settlement
      customer: {
        firstname: userDetails.prenom,
        lastname: userDetails.nom,
        email: userDetails.email,
        phone_number: {
          number: userDetails.phone || '00000000',
          country: userDetails.country || 'bj'
        },
        address: userDetails.address,
        city: userDetails.city,
        country: userDetails.country || 'bj'
      }
    });

    res.json(transaction);
  } catch (err: any) {
    console.error('FedaPay Route Error:', err);
    res.status(500).json({ message: err.message });
  }
});

router.get('/fedapay-debug', async (req, res) => {
  try {
    const apiKey = process.env.FEDAPAY_SECRET_KEY || '';
    const hasKey = !!apiKey;
    const keyPrefix = apiKey.substring(0, 8);
    
    res.json({
      hasKey,
      keyPrefix: hasKey ? `${keyPrefix}...` : 'none',
      keyLength: apiKey.length,
      nodeEnv: process.env.NODE_ENV,
      message: 'FedaPay config status'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// FedaPay: Verify Status
router.post('/fedapay-status', async (req, res) => {
  try {
    const { transactionId } = req.body;
    const isApproved = await fedaPayService.verifyTransaction(transactionId);
    res.json({ status: isApproved ? 'approved' : 'pending' });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
});

// Reservation confirmation after payment success
router.post('/confirm-payment', async (req, res) => {
  try {
    const { paymentIntentId, reservationData, provider = 'stripe' } = req.body;
    
    let isSuccess = false;
    
    if (provider === 'stripe') {
      const stripe = getStripe();
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      isSuccess = paymentIntent.status === 'succeeded';
    } else if (provider === 'paystack') {
      isSuccess = await verifyPaystackTransaction(paymentIntentId);
    } else if (provider === 'fedapay') {
      isSuccess = await fedaPayService.verifyTransaction(paymentIntentId);
    }
    
    if (isSuccess) {
      const { user_id, chambre_id, date_arrivee, date_depart, prix_total, nb_personnes } = reservationData;
      
      const [result] = await pool.execute(
        'INSERT INTO reservations (user_id, chambre_id, date_arrivee, date_depart, prix_total, nb_personnes, statut, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
        [user_id, chambre_id, date_arrivee, date_depart, prix_total, nb_personnes, 'confirmee']
      );

      const reservationId = (result as any).insertId;

      // Record in paiements table
      await pool.execute(
        'INSERT INTO paiements (reservation_id, montant, methode, statut, transaction_id, provider, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [reservationId, prix_total, provider === 'fedapay' ? 'mobile_money' : 'carte', 'paye', paymentIntentId, provider]
      );

      // --- EMAIL NOTIFICATIONS ---
      try {
        const [details]: any = await pool.execute(`
          SELECT 
            u.email as client_email, u.nom as client_nom, u.prenom as client_prenom,
            h.nom as hotel_nom, h.gerant_id,
            c.type as chambre_type, c.numero as chambre_numero,
            m.email as manager_email, m.nom as manager_nom
          FROM users u
          JOIN chambres c ON c.id = ?
          JOIN hotels h ON h.id = c.hotel_id
          JOIN users m ON m.id = h.gerant_id
          WHERE u.id = ?
        `, [chambre_id, user_id]);

        if (details.length > 0) {
          const d = details[0];
          const reservationInfo = {
            ...reservationData,
            hotel_nom: d.hotel_nom,
            chambre_type: d.chambre_type,
            chambre_numero: d.chambre_numero
          };

          // Notify Client
          await emailService.sendReservationConfirmation(
            d.client_email,
            `${d.client_prenom} ${d.client_nom}`,
            reservationInfo
          );

          // Notify Manager
          await emailService.notifyManager(
            d.manager_email,
            d.manager_nom,
            `${d.client_prenom} ${d.client_nom}`,
            reservationInfo
          );
        }
      } catch (emailErr) {
        console.error('Email Notification Error:', emailErr);
        // We don't fail the request if email fails
      }

      res.status(201).json({ 
        message: 'Réservation confirmée après paiement', 
        id: String((result as any).insertId) 
      });
    } else {
      res.status(400).json({ message: 'Le paiement n\'a pas encore été validé' });
    }
  } catch (err: any) {
    console.error('Payment Confirmation Error:', err);
    res.status(500).json({ message: 'Erreur lors de la confirmation du paiement', error: err.message });
  }
});

// Get transactions for a manager
router.get('/manager/:id/transactions', async (req, res) => {
  try {
    const [rows]: any = await pool.execute(`
      SELECT p.*, r.date_arrivee, r.date_depart, u.nom as client_nom, u.prenom as client_prenom, h.nom as hotel_nom
      FROM paiements p
      JOIN reservations r ON p.reservation_id = r.id
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      JOIN users u ON r.user_id = u.id
      WHERE h.gerant_id = ?
      ORDER BY p.created_at DESC
    `, [req.params.id]);
    
    res.json(rows);
  } catch (err: any) {
    res.status(500).json({ message: 'Erreur lors de la récupération des transactions', error: err.message });
  }
});

// Refund a reservation
router.post('/refund', async (req, res) => {
  try {
    const { reservationId, managerId } = req.body;
    
    // 1. Verify manager owns this reservation's hotel
    const [check]: any = await pool.execute(`
      SELECT p.id as paiement_id, p.transaction_id, p.provider, h.gerant_id, r.statut as res_statut
      FROM paiements p
      JOIN reservations r ON p.reservation_id = r.id
      JOIN chambres c ON r.chambre_id = c.id
      JOIN hotels h ON c.hotel_id = h.id
      WHERE r.id = ?
    `, [reservationId]);
    
    if (check.length === 0) {
      return res.status(404).json({ message: 'Paiement non trouvé pour cette réservation' });
    }
    
    const p = check[0];
    if (String(p.gerant_id) !== String(managerId)) {
      return res.status(403).json({ message: 'Non autorisé à rembourser cette réservation' });
    }
    
    if (p.res_statut === 'annulee' || p.res_statut === 'rembourse') {
       // status check
    }

    // 2. Perform refund based on provider
    if (p.provider === 'fedapay') {
      await fedaPayService.refundTransaction(p.transaction_id);
    } else if (p.provider === 'stripe') {
      const stripe = getStripe();
      await stripe.refunds.create({ payment_intent: p.transaction_id });
    } else {
      return res.status(400).json({ message: 'Le remboursement pour ce fournisseur n\'est pas encore supporté automatiquement' });
    }
    
    // 3. Update database
    await pool.execute('UPDATE paiements SET statut = ? WHERE id = ?', ['rembourse', p.paiement_id]);
    await pool.execute('UPDATE reservations SET statut = ? WHERE id = ?', ['annulee', reservationId]);
    
    res.json({ message: 'Remboursement effectué avec succès' });
  } catch (err: any) {
    console.error('Refund error:', err);
    res.status(500).json({ message: 'Erreur lors du remboursement', error: err.message });
  }
});

export default router;
