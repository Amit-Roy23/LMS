import { PDFDocument, PDFFont, PDFPage, rgb, StandardFonts, degrees } from 'pdf-lib';
import QRCode from 'qrcode';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { fileService } from './file.service.js';
import { CERTIFICATE_LOGO_PNG_BASE64 } from '../assets/certificate-logo.js';

/** Editable parts of the certificate (Console → Certificates). */
export interface Signatory {
  name: string;
  title: string;
  /** StoredFile id of the signature image (PNG/JPG), optional */
  signatureFileId?: string | null;
}
export interface CertificateTemplate {
  heading: string;
  statement: string;
  signatory1: Signatory;
  signatory2: Signatory;
  /** Signatory 2 shows the course's own instructor (name and "Course Instructor") */
  signatory2IsInstructor: boolean;
  showFinalScore: boolean;
}

export const DEFAULT_TEMPLATE: CertificateTemplate = {
  heading: 'Certificate of Completion',
  statement: 'has successfully completed all lessons, assessments and projects of the course',
  signatory1: { name: '', title: 'Director, ADSIGN Skill Academy', signatureFileId: null },
  signatory2: { name: '', title: 'Course Instructor', signatureFileId: null },
  signatory2IsInstructor: true,
  showFinalScore: true,
};

const signatorySchema = z.object({
  name: z.string().trim().max(80).default(''),
  title: z.string().trim().max(80).default(''),
  signatureFileId: z.string().uuid().optional().nullable(),
});
const templateSchema = z.object({
  heading: z.string().trim().min(3, 'Add a heading').max(60),
  statement: z.string().trim().min(10, 'Add the completion statement').max(160),
  signatory1: signatorySchema,
  signatory2: signatorySchema,
  signatory2IsInstructor: z.boolean().default(true),
  showFinalScore: z.boolean().default(true),
});

const KEY = 'certificate.template';

export interface CertificateData {
  certificateId: string;
  studentName: string;
  studentId?: string | null;
  courseTitle: string;
  instructorName?: string | null;
  issueDate: Date;
  verificationUrl: string;
  finalScore?: number | null;
  revoked?: boolean;
  template: CertificateTemplate;
}

const BLUE = rgb(0, 100 / 255, 174 / 255);
const RED = rgb(220 / 255, 41 / 255, 12 / 255);
const INK = rgb(0.09, 0.11, 0.14);
const MUTED = rgb(0.4, 0.45, 0.52);

/** pdf-lib's standard fonts only cover Latin-1: replace anything else so a name never breaks the PDF. */
const safe = (t: string) =>
  t
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/₹/g, 'Rs ')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');

function centered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = INK, maxWidth = 700) {
  let s = size;
  const t = safe(text);
  while (s > 8 && font.widthOfTextAtSize(t, s) > maxWidth) s -= 1;
  const w = font.widthOfTextAtSize(t, s);
  page.drawText(t, { x: (page.getWidth() - w) / 2, y, size: s, font, color });
}

export class CertificateTemplateService {
  async get(): Promise<CertificateTemplate> {
    const row = await prisma.setting.findUnique({ where: { key: KEY } });
    if (!row) return DEFAULT_TEMPLATE;
    try {
      const parsed = JSON.parse(row.value);
      return { ...DEFAULT_TEMPLATE, ...parsed, signatory1: { ...DEFAULT_TEMPLATE.signatory1, ...parsed.signatory1 }, signatory2: { ...DEFAULT_TEMPLATE.signatory2, ...parsed.signatory2 } };
    } catch {
      return DEFAULT_TEMPLATE;
    }
  }

  async save(input: unknown) {
    const data = templateSchema.parse(input);
    for (const s of [data.signatory1, data.signatory2]) {
      if (s.signatureFileId) {
        const f = await prisma.storedFile.findUnique({ where: { id: s.signatureFileId }, select: { purpose: true } });
        if (!f || f.purpose !== 'SIGNATURE') throw new BadRequestError('Signature image not found; upload it again');
      }
    }
    const before = await this.get();
    await prisma.setting.upsert({
      where: { key: KEY },
      create: { key: KEY, value: JSON.stringify(data), category: 'CERTIFICATE', description: 'Certificate template' },
      update: { value: JSON.stringify(data) },
    });
    return { before, after: data as CertificateTemplate };
  }

  async uploadSignature(buffer: Buffer, filename: string, mimetype: string, userId: string) {
    const f = await fileService.save({ purpose: 'SIGNATURE', buffer, filename, mimetype, uploadedById: userId });
    return { id: f.id };
  }

  /** Signature image preview for the console (admins only). */
  async readSignature(id: string) {
    const f = await prisma.storedFile.findUnique({ where: { id }, select: { purpose: true } });
    if (!f || f.purpose !== 'SIGNATURE') throw new NotFoundError('Signature not found');
    return fileService.read(id);
  }

  /** Draws the ADSIGN certificate: landscape A4, brand colours, logo, signatures and a QR code. */
  async render(d: CertificateData): Promise<Buffer> {
    const pdf = await PDFDocument.create();
    pdf.setTitle(`Certificate ${d.certificateId}`);
    pdf.setAuthor('ADSIGN Skill Academy');
    const page = pdf.addPage([842, 595]);
    const { width, height } = page.getSize();
    const [bold, regular, serifBoldItalic, italic] = await Promise.all([
      pdf.embedFont(StandardFonts.HelveticaBold),
      pdf.embedFont(StandardFonts.Helvetica),
      pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
      pdf.embedFont(StandardFonts.HelveticaOblique),
    ]);

    // Frame: brand blue outer band with a red accent line
    page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
    page.drawRectangle({ x: 18, y: 18, width: width - 36, height: height - 36, borderColor: BLUE, borderWidth: 6 });
    page.drawRectangle({ x: 30, y: 30, width: width - 60, height: height - 60, borderColor: RED, borderWidth: 1 });
    // Corner blocks
    for (const [x, y] of [[18, height - 58], [width - 58, height - 58], [18, 18], [width - 58, 18]]) {
      page.drawRectangle({ x, y, width: 40, height: 40, color: BLUE });
      page.drawRectangle({ x: x + 14, y: y + 14, width: 12, height: 12, color: RED });
    }

    // Logo
    const logo = await pdf.embedPng(Buffer.from(CERTIFICATE_LOGO_PNG_BASE64, 'base64'));
    const logoH = 74;
    const logoW = (logo.width / logo.height) * logoH;
    page.drawImage(logo, { x: (width - logoW) / 2, y: height - 52 - logoH, width: logoW, height: logoH });

    centered(page, 'ADSIGN SKILL ACADEMY', height - 150, bold, 13, BLUE);
    centered(page, d.template.heading.toUpperCase(), height - 192, bold, 30, INK);
    centered(page, 'This is to certify that', height - 228, regular, 12, MUTED);
    centered(page, d.studentName, height - 272, serifBoldItalic, 34, BLUE, 640);
    page.drawLine({ start: { x: 200, y: height - 284 }, end: { x: width - 200, y: height - 284 }, thickness: 1, color: RED });
    if (d.studentId) centered(page, `Student ID: ${d.studentId}`, height - 302, regular, 10, MUTED);
    centered(page, d.template.statement, height - 330, regular, 12, MUTED);
    centered(page, d.courseTitle, height - 360, bold, 19, INK, 640);
    const issued = d.issueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
    const scoreLine = d.template.showFinalScore && d.finalScore != null ? `  |  Final assessment: ${Math.round(d.finalScore)}%` : '';
    centered(page, `Awarded on ${issued}${scoreLine}`, height - 384, regular, 11, MUTED);

    // Signatures
    const sig2 = d.template.signatory2IsInstructor
      ? { ...d.template.signatory2, name: d.instructorName || d.template.signatory2.name, title: d.template.signatory2.title || 'Course Instructor' }
      : d.template.signatory2;
    const slots: [Signatory, number][] = [
      [d.template.signatory1, 110],
      [sig2, 330],
    ];
    for (const [s, x] of slots) {
      if (!s.name && !s.title) continue;
      if (s.signatureFileId) {
        try {
          const { file, bytes } = await fileService.read(s.signatureFileId);
          const img = file.mimetype === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          const ratio = img.width / img.height;
          let h = 40;
          let w = ratio * h;
          if (w > 170) {
            w = 170;
            h = w / ratio;
          }
          page.drawImage(img, { x: x + (180 - w) / 2, y: 116, width: w, height: h });
        } catch {
          /* a missing signature image never blocks the certificate */
        }
      }
      page.drawLine({ start: { x, y: 112 }, end: { x: x + 180, y: 112 }, thickness: 0.8, color: MUTED });
      const name = safe(s.name);
      const title = safe(s.title);
      if (name) page.drawText(name, { x: x + (180 - bold.widthOfTextAtSize(name, 11)) / 2, y: 97, size: 11, font: bold, color: INK });
      if (title) page.drawText(title, { x: x + (180 - regular.widthOfTextAtSize(title, 9)) / 2, y: 84, size: 9, font: regular, color: MUTED });
    }

    // QR code and certificate number
    const qr = await pdf.embedPng(await QRCode.toBuffer(d.verificationUrl, { width: 220, margin: 1, color: { dark: '#0064AE', light: '#ffffff' } }));
    page.drawImage(qr, { x: width - 182, y: 78, width: 96, height: 96 });
    const sc = 'Scan to verify';
    page.drawText(sc, { x: width - 182 + (96 - bold.widthOfTextAtSize(sc, 8)) / 2, y: 66, size: 8, font: bold, color: BLUE });
    const idText = `Certificate No. ${d.certificateId}`;
    page.drawText(idText, { x: width - 72 - bold.widthOfTextAtSize(idText, 9), y: 50, size: 9, font: bold, color: INK });
    const url = safe(d.verificationUrl.replace(/^https?:\/\//, ''));
    page.drawText(url, { x: 60, y: 50, size: 8, font: italic, color: MUTED });

    if (d.revoked) {
      page.drawText('REVOKED', { x: 190, y: 220, size: 110, font: bold, color: RED, opacity: 0.22, rotate: degrees(18) });
    }
    return Buffer.from(await pdf.save());
  }
}

export const certificateTemplateService = new CertificateTemplateService();
