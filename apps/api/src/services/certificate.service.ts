import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import QRCode from 'qrcode';
import { prisma } from '../lib/prisma.js';
import { certificateTemplateService, DEFAULT_TEMPLATE, CertificateTemplate } from './certificate-template.service.js';
import { progressionService } from './progression.service.js';
import { generateCertificateId } from '../lib/utils.js';
import { config } from '../config/env.js';
import { BadRequestError, NotFoundError } from '../lib/errors.js';
import { CertificateStatus } from '@academy/shared';
import { logger } from '../lib/logger.js';

export class CertificateService {
  /** Public link that renders the certificate PDF on demand (works on any host, no stored file). */
  pdfUrl(certificateId: string) {
    return `/api/v1/certificates/${encodeURIComponent(certificateId)}/pdf`;
  }

  /**
   * Draws a certificate PDF from the database. The signatories saved when it was issued are used,
   * so changing the director later does not alter certificates already given out.
   */
  async renderPdf(certificateId: string) {
    const cert = await prisma.certificate.findUnique({
      where: { certificateId },
      include: {
        student: { select: { id: true, name: true, studentId: true } },
        course: { select: { id: true, title: true, instructor: { select: { name: true } }, finalAssessment: { select: { id: true } } } },
      },
    });
    if (!cert) throw new NotFoundError('Certificate not found');
    const meta = (cert.metadata as any) || {};
    const template: CertificateTemplate = meta.template ? { ...DEFAULT_TEMPLATE, ...meta.template } : await certificateTemplateService.get();
    const finalScore = cert.course.finalAssessment
      ? (await prisma.examAttempt.findFirst({ where: { finalAssessmentId: cert.course.finalAssessment.id, studentId: cert.studentId, isPassed: true }, orderBy: { scorePercent: 'desc' }, select: { scorePercent: true } }))?.scorePercent ?? null
      : null;
    const buffer = await certificateTemplateService.render({
      certificateId: cert.certificateId,
      studentName: meta.studentName || cert.student.name,
      studentId: cert.student.studentId,
      courseTitle: meta.courseTitle || cert.course.title,
      instructorName: meta.instructorName || cert.course.instructor?.name,
      issueDate: cert.issuedAt,
      verificationUrl: meta.verificationUrl || `${config.clientUrl}/verify/${cert.certificateId}`,
      finalScore,
      revoked: cert.status !== CertificateStatus.VALID,
      template,
    });
    return { buffer, cert };
  }

  async issueCertificateIfEligible(courseId: string, studentId: string) {
    const progression = await progressionService.getCourseProgression(courseId, studentId);

    if (!progression.certificateEligible) {
      throw new BadRequestError('Student has not yet completed all prerequisites for certificate issuance');
    }

    // Check if certificate already exists
    const existing = await prisma.certificate.findUnique({
      where: {
        studentId_courseId: {
          studentId,
          courseId,
        },
      },
    });

    if (existing) {
      return existing;
    }

    const student = await prisma.user.findUnique({ where: { id: studentId } });
    const course = await prisma.course.findUnique({ where: { id: courseId } });

    if (!student || !course) {
      throw new NotFoundError('Student or Course not found');
    }

    const certId = generateCertificateId();
    const verificationUrl = `${config.clientUrl}/verify/${certId}`;
    const issueDate = new Date();

    // The template and signatories in force today are saved with the certificate
    const [template, instructor] = await Promise.all([
      certificateTemplateService.get(),
      prisma.user.findUnique({ where: { id: course.instructorId }, select: { name: true } }),
    ]);

    const certificate = await prisma.certificate.create({
      data: {
        certificateId: certId,
        studentId,
        courseId,
        issuedAt: issueDate,
        status: CertificateStatus.VALID,
        pdfUrl: this.pdfUrl(certId),
        metadata: {
          studentName: student.name,
          courseTitle: course.title,
          instructorName: instructor?.name || null,
          verificationUrl,
          template,
        } as any,
      },
    });

    // Mark Enrollment as COMPLETED
    await prisma.enrollment.updateMany({
      where: { studentId, courseId },
      data: { status: 'COMPLETED', completedAt: issueDate },
    });

    // Create Notification
    await prisma.notification.create({
      data: {
        userId: studentId,
        title: '🎉 Congratulations! Certificate Issued',
        message: `You have successfully completed ${course.title}. Your certificate ${certId} is ready for download.`,
        type: 'CERTIFICATE_ISSUED',
        link: `/student/certificates`,
      },
    });

    logger.info({ certId, studentId, courseId }, 'Certificate issued and generated successfully');

    return certificate;
  }

  async verifyCertificate(certificateId: string) {
    const cert = await prisma.certificate.findUnique({
      where: { certificateId },
      include: {
        student: { select: { id: true, name: true, email: true, avatar: true } },
        course: { select: { id: true, title: true, slug: true, description: true } },
      },
    });

    if (!cert) {
      throw new NotFoundError(`Certificate ${certificateId} was not found or is invalid`);
    }

    return {
      certificateId: cert.certificateId,
      studentName: cert.student.name,
      studentEmail: cert.student.email,
      courseTitle: cert.course.title,
      courseSlug: cert.course.slug,
      issuedAt: cert.issuedAt,
      revokedAt: cert.revokedAt,
      status: cert.status,
      pdfUrl: this.pdfUrl(cert.certificateId),
      isValid: cert.status === CertificateStatus.VALID,
    };
  }

  async revokeCertificate(certificateId: string, reason?: string) {
    const cert = await prisma.certificate.findUnique({
      where: { certificateId },
    });

    if (!cert) {
      throw new NotFoundError('Certificate not found');
    }

    const updated = await prisma.certificate.update({
      where: { certificateId },
      data: {
        status: CertificateStatus.REVOKED,
        revokedAt: new Date(),
        metadata: {
          ...((cert.metadata as any) || {}),
          revocationReason: reason || 'Revoked by administrator',
        },
      },
    });

    return updated;
  }
}

export const certificateService = new CertificateService();
