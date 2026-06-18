import PDFDocument from 'pdfkit';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

export interface ReceiptData {
  bookingId: string;
  userName: string;
  origin: string;
  destination: string;
  departureTime: string;
  price: number;
  vatAmount: number;
  tocName: string;
}

export class ReceiptService {
  private s3Client: S3Client;
  private bucketName = process.env.AWS_S3_BUCKET || 'thomas-ai-receipts';
  private isMock = process.env.AWS_ACCESS_KEY_ID === 'mock_key';

  constructor() {
    this.s3Client = new S3Client({
      region: process.env.AWS_REGION || 'eu-west-2',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });
  }

  /**
   * Generates a VAT-compliant PDF receipt and uploads it to S3.
   * Returns the S3 URL.
   */
  async generateReceipt(data: ReceiptData): Promise<string> {
    const fileName = `receipts/receipt-${data.bookingId}-${Date.now()}.pdf`;
    
    // Create PDF in memory
    const doc = new PDFDocument();
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));

    // Add content
    doc.fontSize(20).text('Thomas AI - Travel Receipt', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`Booking Reference: ${data.bookingId}`);
    doc.text(`Passenger: ${data.userName}`);
    doc.text(`TOC: ${data.tocName}`);
    doc.moveDown();

    doc.text(`From: ${data.origin}`);
    doc.text(`To: ${data.destination}`);
    doc.text(`Date/Time: ${new Date(data.departureTime).toLocaleString()}`);
    doc.moveDown();

    doc.text('-----------------------------------');
    doc.text(`Price (inc. VAT): £${data.price.toFixed(2)}`);
    doc.text(`VAT (20%): £${data.vatAmount.toFixed(2)}`);
    doc.text('-----------------------------------');
    doc.moveDown();

    doc.fontSize(10).text('Thank you for choosing Thomas AI. This is a VAT-compliant receipt.', { align: 'center' });

    doc.end();

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });

    if (this.isMock) {
      console.log(`[MOCK S3] Uploading ${fileName} to bucket ${this.bucketName}`);
      return `https://${this.bucketName}.s3.${process.env.AWS_REGION || 'eu-west-2'}.amazonaws.com/${fileName}`;
    }

    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: fileName,
        Body: buffer,
        ContentType: 'application/pdf',
        ServerSideEncryption: 'AES256',
      });

      await this.s3Client.send(command);
      
      const url = `https://${this.bucketName}.s3.${process.env.AWS_REGION || 'eu-west-2'}.amazonaws.com/${fileName}`;
      console.log(`Successfully uploaded receipt to S3: ${url}`);
      return url;
    } catch (error) {
      console.error('Error uploading receipt to S3:', error);
      throw new Error('Failed to upload receipt to cloud storage');
    }
  }
}
