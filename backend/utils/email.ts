import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com', // fallback or placeholder
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html }: { to: string, subject: string, html: string }) {
  try {
    const transport = getTransporter();
    await transport.sendMail({
      from: `"HôteEase" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`Email sent to ${to}: ${subject}`);
  } catch (error) {
    console.error('Email sending failed:', error);
  }
}

export function getApprovalEmailTemplate(userName: string) {
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
      <h2 style="color: #4F46E5;">Félicitations ${userName} !</h2>
      <p>Nous avons le plaisir de vous informer que votre compte partenaire sur <strong>HôteEase</strong> a été validé par notre équipe.</p>
      <p>Vous pouvez dès maintenant commencer à publier vos établissements et gérer vos réservations.</p>
      <div style="margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'https://hosteease.com'}/gerant/dashboard" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold;">Accéder à mon Dashboard</a>
      </div>
      <p style="color: #666; font-size: 12px;">Si vous avez des questions, n'hésitez pas à contacter notre support.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin-top: 30px;" />
      <p style="color: #999; font-size: 10px; text-align: center;">© ${new Date().getFullYear()} HôteEase. Tous droits réservés.</p>
    </div>
  `;
}

export function getRejectionEmailTemplate(userName: string) {
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
      <h2 style="color: #EF4444;">Mise à jour de votre dossier</h2>
      <p>Bonjour ${userName},</p>
      <p>Nous avons examiné votre demande de partenariat pour <strong>HôteEase</strong>.</p>
      <p>Malheureusement, nous ne pouvons pas valider votre compte en l'état actuel des informations fournies.</p>
      <p>Nous vous invitons à vérifier votre numéro IFU et la qualité de la pièce d'identité (KYC) transmise.</p>
      <p>Vous pouvez contacter notre support pour obtenir plus de détails sur les raisons de ce refus.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin-top: 30px;" />
      <p style="color: #999; font-size: 10px; text-align: center;">© ${new Date().getFullYear()} HôteEase. Tous droits réservés.</p>
    </div>
  `;
}
