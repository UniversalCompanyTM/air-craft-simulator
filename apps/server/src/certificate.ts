/**
 * Dynamic PDF certificate generation with a QR verification code.
 *
 * Produces a formal, printable credential that a user can download or share.
 * Each certificate carries a unique ID and a verification URL so recipients
 * (e.g., on LinkedIn) can validate it against the server.
 */

import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { type IssuedCertificate, type CertificateTemplate } from '@aircraft/shared';

export interface CertificateContext {
  template: CertificateTemplate;
  recipientName: string;
  recipientUid: string;
  totalHoursSeconds: number;
  verificationBase: string; // e.g. https://aircraft.dev/verify
}

export interface CertificateResult {
  certificateId: string;
  pdfBuffer: Buffer;
  verificationUrl: string;
}

export const generateCertificateId = (seed: string): string => {
  // Simple deterministic 8-char alphanumeric hash (FNV-1a, uppercase).
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  const n = (h >>> 0).toString(36).toUpperCase().padStart(8, '0');
  return `AC-${n}`;
};

export async function generateCertificate(ctx: CertificateContext): Promise<CertificateResult> {
  const certificateId = generateCertificateId(`${ctx.recipientUid}:${ctx.template.id}`);
  const verificationUrl = `${ctx.verificationBase}/${certificateId}`;

  const doc = new PDFDocument({ size: 'A4', layout: 'landscape' });
  const chunks: Buffer[] = [];
  doc.on('data', (c) => chunks.push(c));

  // Frame.
  const pageW = doc.page.width;
  const pageH = doc.page.height;
  const margin = 60;
  doc
    .lineWidth(2)
    .rect(margin, margin, pageW - margin * 2, pageH - margin * 2)
    .stroke();

  // Title block.
  doc.fillColor('#0a0e1a').font('Helvetica-Bold').fontSize(30).text('Air Craft', pageW / 2, 90, { align: 'center' });
  doc
    .fillColor('#38d5ff')
    .font('Helvetica-Bold')
    .fontSize(22)
    .text(ctx.template.title, pageW / 2, 130, { align: 'center' });
  doc.fillColor('#666').font('Helvetica').fontSize(13).text(ctx.template.subtitle, pageW / 2, 158, { align: 'center' });

  // Body.
  doc
    .fillColor('#0a0e1a')
    .font('Helvetica')
    .fontSize(15)
    .text('This certifies that', pageW / 2, 210, { align: 'center' });
  doc.fillColor('#0a0e1a').font('Helvetica-Bold').fontSize(34).text(ctx.recipientName, pageW / 2, 240, { align: 'center' });
  doc
    .fillColor('#0a0e1a')
    .font('Helvetica')
    .fontSize(15)
    .text('has demonstrated the following competencies in the Air Craft Flight Academy:', pageW / 2, 300, {
      align: 'center',
    });

  const hours = Math.floor(ctx.totalHoursSeconds / 3600);
  doc
    .fillColor('#0a0e1a')
    .font('Helvetica')
    .fontSize(13)
    .text(`Flight hours recorded at issue: ${hours} h`, pageW / 2, 335, { align: 'center' });

  // Skill checklist in two columns.
  const colW = (pageW - margin * 2) / 2;
  ctx.template.skillChecklist.forEach((skill, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + 30 + col * colW;
    const y = 380 + row * 28;
    doc.fillColor('#38d5ff').fontSize(14).text('✓', x, y, { lineBreak: false });
    doc.fillColor('#0a0e1a').font('Helvetica').fontSize(13).text(skill, x + 26, y + 1, { lineBreak: false });
  });

  // Footer: issue date + verification ID.
  const issuedAt = new Date().toUTCString();
  doc.fillColor('#888').font('Helvetica').fontSize(11).text(`Issued: ${issuedAt}`, margin + 30, pageH - 80);
  doc.text(`Certificate ID: ${certificateId}`, margin + 30, pageH - 62);

  // QR code (verification URL).
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, { margin: 1, width: 128 });
  const qrData = Buffer.from(qrDataUrl.split(',')[1], 'base64');
  doc.image(qrData, pageW - margin - 130, pageH - margin - 130, { width: 120, height: 120 });
  doc.fillColor('#888').font('Helvetica').fontSize(9).text('Scan to verify', pageW - margin - 110, pageH - margin - 118, { width: 100, align: 'center' });

  doc.end();
  const pdfBuffer = Buffer.concat(chunks);

  const issued: IssuedCertificate = {
    certificateId,
    templateId: ctx.template.id,
    recipientUid: ctx.recipientUid,
    recipientName: ctx.recipientName,
    issuedAt: Date.now(),
    totalHoursAtIssue: ctx.totalHoursSeconds,
    verificationUrl,
    qrPayload: verificationUrl,
  };

  return { certificateId, pdfBuffer, verificationUrl };
}
