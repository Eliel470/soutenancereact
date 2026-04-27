import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const emailService = {
  getTransporter() {
    // These should be set in .env
    const host = process.env.SMTP_HOST;
    const port = parseInt(process.env.SMTP_PORT || '587');
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      console.warn('SMTP configuration missing. Email notifications will be skipped.');
      return null;
    }

    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });
  },

  async sendEmail(options: EmailOptions) {
    const transporter = this.getTransporter();
    if (!transporter) return;

    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || `"HôteEase" <${process.env.SMTP_USER}>`,
        ...options,
      });
      console.log(`Email sent to ${options.to}`);
    } catch (error) {
      console.error('Failed to send email:', error);
    }
  },

  async sendReservationConfirmation(
    clientEmail: string, 
    clientName: string, 
    reservationDetails: any
  ) {
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h1 style="color: #4f46e5;">Confirmation de Réservation</h1>
        <p>Bonjour <strong>${clientName}</strong>,</p>
        <p>Bonne nouvelle ! Votre réservation a été confirmée avec succès.</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; rounded-radius: 10px; margin: 20px 0;">
          <h2 style="margin-top: 0; font-size: 18px;">Détails de votre séjour</h2>
          <p><strong>Hôtel :</strong> ${reservationDetails.hotel_nom}</p>
          <p><strong>Chambre :</strong> ${reservationDetails.chambre_type}</p>
          <p><strong>Arrivée :</strong> ${new Date(reservationDetails.date_arrivee).toLocaleDateString('fr-FR')}</p>
          <p><strong>Départ :</strong> ${new Date(reservationDetails.date_depart).toLocaleDateString('fr-FR')}</p>
          <p><strong>Prix Total :</strong> ${reservationDetails.prix_total} XOF</p>
        </div>

        <p>L'équipe de l'établissement vous attend avec impatience.</p>
        <p>Merci d'avoir choisi <strong>HôteEase</strong> !</p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        <p style="font-size: 12px; color: #6b7280; text-align: center;">
          Ceci est un message automatique, merci de ne pas y répondre directement.
        </p>
      </div>
    `;

    await this.sendEmail({
      to: clientEmail,
      subject: `Confirmation de votre réservation - ${reservationDetails.hotel_nom}`,
      html,
    });
  },

  async notifyManager(
    managerEmail: string, 
    managerName: string, 
    clientName: string, 
    reservationDetails: any
  ) {
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h1 style="color: #4f46e5;">Nouvelle Réservation !</h1>
        <p>Bonjour <strong>${managerName}</strong>,</p>
        <p>Vous avez reçu une nouvelle réservation confirmée pour votre établissement <strong>${reservationDetails.hotel_nom}</strong>.</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; rounded-radius: 10px; margin: 20px 0;">
          <h2 style="margin-top: 0; font-size: 18px;">Détails du client</h2>
          <p><strong>Client :</strong> ${clientName}</p>
          <p><strong>Chambre :</strong> ${reservationDetails.chambre_type} (N°${reservationDetails.chambre_numero})</p>
          <p><strong>Dates :</strong> Du ${new Date(reservationDetails.date_arrivee).toLocaleDateString('fr-FR')} au ${new Date(reservationDetails.date_depart).toLocaleDateString('fr-FR')}</p>
          <p><strong>Montant :</strong> ${reservationDetails.prix_total} XOF</p>
        </div>

        <p>Vous pouvez consulter les détails complets dans votre tableau de bord gérant.</p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        <p style="font-size: 12px; color: #6b7280; text-align: center;">
          Notifications HôteEase Business
        </p>
      </div>
    `;

    await this.sendEmail({
      to: managerEmail,
      subject: `Nouvelle réservation reçue - ${clientName}`,
      html,
    });
  },

  async sendWelcomeEmail(email: string, name: string) {
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h1 style="color: #4f46e5;">Bienvenue sur HôteEase !</h1>
        <p>Bonjour <strong>${name}</strong>,</p>
        <p>Nous sommes ravis de vous compter parmi nos membres. Votre compte a été créé avec succès.</p>
        <p>Découvrez dès maintenant les plus beaux établissements du Bénin et planifiez votre prochain séjour en toute sérénité.</p>
        
        <div style="margin: 30px 0; text-align: center;">
          <a href="${process.env.VITE_APP_URL || '#'}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">Explorer les hôtels</a>
        </div>

        <p>Merci de votre confiance.</p>
        <p>L'équipe <strong>HôteEase</strong></p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: "Bienvenue sur HôteEase !",
      html,
    });
  },

  async sendStatusUpdateEmail(email: string, name: string, hotelName: string, status: string, customMessage?: string) {
    const statusLabels: { [key: string]: string } = {
      'confirmee': 'Confirmée',
      'annulee': 'Annulée',
      'refusee': 'Refusée',
      'terminee': 'Terminée',
      'en_attente': 'En attente'
    };

    const label = statusLabels[status] || status;
    const color = status === 'annulee' || status === 'refusee' ? '#dc2626' : (status === 'confirmee' ? '#059669' : '#4f46e5');

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
        <h1 style="color: #4f46e5;">Mise à jour de votre réservation</h1>
        <p>Bonjour <strong>${name}</strong>,</p>
        <p>Le statut de votre réservation à l'établissement <strong>${hotelName}</strong> a été mis à jour.</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 10px; margin: 20px 0; text-align: center;">
          <p style="margin: 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Nouveau Statut</p>
          <p style="margin: 10px 0 0 0; font-size: 24px; font-weight: 900; color: ${color};">${label}</p>
        </div>

        ${customMessage ? `<div style="background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; color: #b91c1c; font-size: 14px;">${customMessage}</div>` : ''}

        <p>Vous pouvez consulter les détails de votre réservation dans votre espace client.</p>
        <p>Merci d'utiliser <strong>HôteEase</strong>.</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: `Mise à jour réservation : ${label}`,
      html,
    });
  },

  async sendPartnerApproval(email: string, name: string) {
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #e5e7eb; border-radius: 16px;">
        <h2 style="color: #4f46e5; margin-top: 0;">Félicitations ${name} !</h2>
        <p>Nous avons le plaisir de vous informer que votre compte partenaire sur <strong>HôteEase</strong> a été validé par notre équipe.</p>
        <p>Vous pouvez dès maintenant commencer à publier vos établissements et gérer vos réservations.</p>
        <div style="margin: 30px 0;">
          <a href="${process.env.VITE_APP_URL || '#'}/gerant/dashboard" style="background-color: #4f46e5; color: white; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">Accéder à mon Dashboard</a>
        </div>
        <p style="color: #6b7280; font-size: 14px;">Si vous avez des questions, n'hésitez pas à répondre à cet email ou à contacter notre support.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        <p style="color: #9ca3af; font-size: 11px; text-align: center;">© ${new Date().getFullYear()} HôteEase. Tous droits réservés.</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Votre compte partenaire HôteEase a été validé !',
      html
    });
  },

  async sendPartnerRejection(email: string, name: string) {
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #e5e7eb; border-radius: 16px;">
        <h2 style="color: #ef4444; margin-top: 0;">Mise à jour de votre dossier</h2>
        <p>Bonjour ${name},</p>
        <p>Nous avons examiné votre demande de partenariat pour <strong>HôteEase</strong>.</p>
        <p>Malheureusement, nous ne pouvons pas valider votre compte en l'état actuel des informations fournies.</p>
        <p>Nous vous invitons à vérifier votre numéro IFU et la qualité de la pièce d'identité (Recto/Verso) transmise.</p>
        <p>Vous pouvez contacter notre support pour obtenir plus de détails ou soumettre à nouveau vos documents.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        <p style="color: #9ca3af; font-size: 11px; text-align: center;">© ${new Date().getFullYear()} HôteEase. Tous droits réservés.</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Mise à jour concernant votre demande de partenariat HôteEase',
      html
    });
  },

  async sendPasswordResetEmail(email: string, name: string, token: string) {
    const resetUrl = `${process.env.VITE_APP_URL || '#'}/reset-password?token=${token}`;
    
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 30px; border: 1px solid #e5e7eb; border-radius: 16px;">
        <h2 style="color: #4f46e5; margin-top: 0;">Réinitialisation de mot de passe</h2>
        <p>Bonjour ${name},</p>
        <p>Vous avez demandé la réinitialisation de votre mot de passe pour votre compte <strong>HôteEase</strong>.</p>
        <p>Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe. Ce lien est valable pendant 1 heure.</p>
        <div style="margin: 30px 0; text-align: center;">
          <a href="${resetUrl}" style="background-color: #4f46e5; color: white; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: bold; display: inline-block;">Réinitialiser mon mot de passe</a>
        </div>
        <p style="color: #6b7280; font-size: 14px;">Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.</p>
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 30px 0;" />
        <p style="color: #9ca3af; font-size: 11px; text-align: center;">© ${new Date().getFullYear()} HôteEase. Tous droits réservés.</p>
      </div>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Réinitialisation de votre mot de passe - HôteEase',
      html
    });
  }
};
