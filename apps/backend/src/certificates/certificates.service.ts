import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OnEvent } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { customAlphabet } from 'nanoid';
import { Certificate, CertStatus } from './entities/certificate.entity';
import { PdfService } from './pdf.service';
import { IpfsService } from '../ipfs/ipfs.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { UsersService } from '../users/users.service';
import { CoursesService } from '../courses/courses.service';

const nanoid = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 8);

interface ExamPassedEvent {
  studentId:    string;
  courseId:     string;
  enrollmentId: string;
  score:        number;
}

@Injectable()
export class CertificatesService {
  private readonly logger = new Logger(CertificatesService.name);

  constructor(
    @InjectRepository(Certificate) private readonly certRepo: Repository<Certificate>,
    private readonly pdfService:        PdfService,
    private readonly ipfsService:       IpfsService,
    private readonly blockchainService: BlockchainService,
    private readonly usersService:      UsersService,
    private readonly coursesService:    CoursesService,
    private readonly config:            ConfigService,
    @InjectQueue('issuance') private readonly issuanceQueue: Queue,
  ) {}

  // ─── Event Listener: triggered when a student passes the course exam ────────

  @OnEvent('exam.passed', { async: true })
  async handleExamPassed(event: ExamPassedEvent): Promise<void> {
    this.logger.log(`exam.passed event received: student=${event.studentId}, course=${event.courseId}`);

    // Idempotency: check if already issued or pending
    const existing = await this.certRepo.findOne({
      where: { studentId: event.studentId, courseId: event.courseId },
    });
    if (existing) {
      this.logger.warn(`Certificate already exists for student=${event.studentId} in course=${event.courseId}`);
      return;
    }

    await this.issueCertificateNow(event.studentId, event.courseId, event.enrollmentId, event.score);
  }

  // ─── Core Issuance Pipeline ─────────────────────────────────────────────────

  /**
   * Full synchronous certificate issuance pipeline:
   *  1. Generate UUID & DB record (generating)
   *  2. Generate PDF (Puppeteer)
   *  3. Upload PDF to IPFS (Pinata) → get CID
   *  4. Submit TX to Hyperledger Besu → get txHash
   *  5. Update DB record (issued)
   */
  async issueCertificateNow(
    studentId:    string,
    courseId:     string,
    enrollmentId: string,
    score:        number,
  ): Promise<Certificate> {
    const year          = new Date().getFullYear();
    const certificateId = `CERT-${year}-${nanoid()}`;

    // Create DB record in GENERATING state immediately
    let cert = this.certRepo.create({
      certificateId,
      studentId,
      courseId,
      enrollmentId,
      institutionName: this.config.get('INSTITUTION_NAME', 'MetaLearn Academy'),
      status:          CertStatus.GENERATING,
      metadata:        { score },
    });
    cert = await this.certRepo.save(cert);

    this.logger.log(`Starting real-time synchronous issuance for ${certificateId}`);

    // Directly execute the core generation logic
    return this.generateAndIssueCertificate(
      certificateId,
      studentId,
      courseId,
      score,
    );
  }

  /**
   * Core generator (processed by BullMQ Worker sequentially)
   */
  async generateAndIssueCertificate(
    certificateId: string,
    studentId:    string,
    courseId:     string,
    score:        number,
  ): Promise<Certificate> {
    let cert = await this.certRepo.findOne({ where: { certificateId }});
    if (!cert) throw new Error(`Certificate ${certificateId} not found in DB`);

    try {
      // Step 2: Load student and course info
      cert.status = CertStatus.GENERATING;
      await this.certRepo.save(cert);

      const [student, course] = await Promise.all([
        this.usersService.findById(studentId),
        this.coursesService.findOne(courseId),
      ]);

      const issuedAt = new Date().toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      });

      // Step 3: Generate PDF
      const pdfBuffer = await this.pdfService.generateCertificatePdf({
        certificateId,
        studentName: student.fullName,
        courseName:  course.title,
        institution: cert.institutionName,
        issuedAt,
      });

      // Step 4: Upload PDF to IPFS
      const ipfsCid = await this.ipfsService.uploadPdf(
        pdfBuffer,
        `${certificateId}.pdf`,
        {
          certificateId,
          studentId,
          courseId,
          issuedAt,
        },
      );
      cert.ipfsHash = ipfsCid;

      // Upload metadata JSON alongside
      await this.ipfsService.uploadJson(
        {
          certificateId,
          studentId,
          studentName: student.fullName,
          courseId,
          courseName:  course.title,
          institution: cert.institutionName,
          score,
          issuedAt,
          ipfsHash:    ipfsCid,
          schemaVersion: '1.0',
        },
        `${certificateId}-metadata.json`,
      );

      // Step 5: Submit TX to Hyperledger Besu
      const { txHash, blockNumber } = await this.blockchainService.issueCertificate({
        certificateId,
        studentId,
        studentName: student.fullName,
        courseName:  course.title,
        institution: cert.institutionName,
        ipfsHash:    ipfsCid,
      });

      // Step 6: Update DB record → ISSUED
      cert.status               = CertStatus.ISSUED;
      cert.blockchainTxHash     = txHash;
      cert.blockchainBlockNum   = blockNumber;
      cert.issuedAt             = new Date();
      cert = await this.certRepo.save(cert);

      this.logger.log(`✅ Certificate issued: ${certificateId} (TX: ${txHash})`);
      return cert;

    } catch (err) {
      this.logger.error(`Certificate issuance failed for ${certificateId}: ${err.message}`, err.stack);
      cert.status   = CertStatus.FAILED;
      cert.metadata = { ...cert.metadata, error: err.message };
      await this.certRepo.save(cert);
      throw err;
    }
  }

  // ─── Read Operations ────────────────────────────────────────────────────────

  async findAll(): Promise<Certificate[]> {
    return this.certRepo.find({
      relations: ['student', 'course'],
      order: { createdAt: 'DESC' },
    });
  }

  async findById(certId: string): Promise<Certificate> {
    const cert = await this.certRepo.findOne({
      where: [{ id: certId }, { certificateId: certId }],
      relations: ['student', 'course'],
    });
    if (!cert) throw new NotFoundException('Certificate not found');
    return cert;
  }

  async findByStudent(studentId: string): Promise<Certificate[]> {
    return this.certRepo.find({
      where: { studentId },
      relations: ['course'],
      order: { createdAt: 'DESC' },
    });
  }

  async revoke(certificateId: string, reason: string): Promise<Certificate> {
    const cert = await this.findById(certificateId);
    await this.blockchainService.revokeCertificate(cert.certificateId, reason);
    cert.status = CertStatus.REVOKED;
    return this.certRepo.save(cert);
  }

  async reissueFailed(certIdOrUuid: string): Promise<Certificate> {
    const cert = await this.certRepo.findOne({
      where: [{ id: certIdOrUuid }, { certificateId: certIdOrUuid }],
      relations: ['student', 'course'],
    });
    if (!cert) throw new NotFoundException('Certificate not found');

    // Allow re-issuing if: failed, generating, or issued but no txHash
    const canReissue = cert.status === CertStatus.FAILED ||
      cert.status === CertStatus.GENERATING ||
      (cert.status === CertStatus.ISSUED && !cert.blockchainTxHash);

    if (!canReissue) {
      throw new Error(`Cannot re-issue certificate in status: ${cert.status} (already has blockchain tx: ${cert.blockchainTxHash})`);
    }

    // Reset status so the pipeline picks it up fresh
    cert.status = CertStatus.GENERATING;
    cert.blockchainTxHash = null;
    cert.blockchainBlockNum = null;
    cert.issuedAt = null;
    await this.certRepo.save(cert);

    this.logger.log(`Admin triggered re-issuance for ${cert.certificateId}`);
    return this.generateAndIssueCertificate(
      cert.certificateId,
      cert.studentId,
      cert.courseId,
      cert.metadata?.score ?? 100,
    );
  }

  async manualIssue(studentId: string, courseId: string, enrollmentId: string): Promise<Certificate> {
    const existing = await this.certRepo.findOne({
      where: { studentId, courseId },
    });
    if (existing) {
      return existing; // Return if existing
    }
    return this.issueCertificateNow(studentId, courseId, enrollmentId, 100);
  }
}
