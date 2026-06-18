import nodemailer from 'nodemailer';
import fs from 'node:fs';

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async sendReceipt(to: string, receiptUrl: string, bookingDetails: any, bccEmail?: string) {
    const mailOptions = {
      from: `"Thomas AI Receipts" <${process.env.SMTP_USER}>`,
      to,
      bcc: bccEmail,
      subject: `Your Thomas AI Travel Receipt - ${bookingDetails.id}`,
      text: `Hi ${bookingDetails.user_name},\n\nPlease find your receipt for your journey from ${bookingDetails.origin} to ${bookingDetails.destination} attached.\n\nThank you for choosing Thomas AI!`,
      attachments: [
        {
          filename: `receipt-${bookingDetails.id}.pdf`,
          path: receiptUrl,
        },
      ],
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Receipt email sent to ${to}${bccEmail ? ` (BCC: ${bccEmail})` : ''}`);
    } catch (error) {
      console.error('Failed to send receipt email:', error);
      throw error;
    }
  }
}
