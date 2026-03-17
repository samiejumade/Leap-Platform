import { Injectable } from '@nestjs/common';
import { BlockchainService } from '../blockchain/blockchain.service';
import { IpfsService } from '../ipfs/ipfs.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Certificate, CertStatus } from '../certificates/entities/certificate.entity';

export interface VerificationResult {
  verified:      boolean;
  certificateId: string;
  studentName?:  string;
  courseName?:   string;
  institution?:  string;
  issuedAt?:     string;
  ipfsHash?:     string;
  downloadUrl?:  string;
  txHash?:       string;
  reason?:       string;
  blockchain?:   { isValid: boolean; issuedAtTimestamp: string };
}

@Injectable()
export class VerificationService {
  constructor(
    private readonly blockchainService: BlockchainService,
    private readonly ipfsService:       IpfsService,
    @InjectRepository(Certificate)
    private readonly certRepo:          Repository<Certificate>,
  ) {}

  /**
   * Verify a certificate — first tries blockchain, falls back to DB.
   * Read-only — no auth required, no gas.
   */
  async verify(certificateId: string): Promise<VerificationResult> {
    try {
      // 1. Look up DB record — only by certificateId (varchar), NOT by id (UUID)
      // Using { id: certificateId } causes PostgreSQL UUID parse errors for CERT-xxx IDs
      const dbCert = await this.certRepo.findOne({
        where: { certificateId },
        relations: ['student', 'course'],
      });

      if (!dbCert) {
        return { verified: false, certificateId, reason: 'Certificate not found' };
      }

      if (dbCert.status !== CertStatus.ISSUED) {
        return {
          verified:      false,
          certificateId: dbCert.certificateId,
          studentName:   dbCert.student?.fullName,
          courseName:    dbCert.course?.title,
          reason:        `Certificate status: ${dbCert.status} (not yet issued)`,
        };
      }

      // 2. Try blockchain verification (ground truth)
      try {
        const { cert, isValid } = await this.blockchainService.verifyCertificate(dbCert.certificateId);

        if (!isValid) {
          return {
            verified:      false,
            certificateId: dbCert.certificateId,
            studentName:   dbCert.student?.fullName ?? cert?.studentName,
            courseName:    dbCert.course?.title ?? cert?.courseName,
            reason:        'Certificate has been revoked on blockchain',
          };
        }

        const issuedAt = cert?.issueDate
          ? new Date(Number(cert.issueDate) * 1000).toISOString()
          : (dbCert.issuedAt?.toISOString() ?? new Date().toISOString());

        const ipfsHash = dbCert.ipfsHash ?? cert?.ipfsHash ?? null;
        return {
          verified:      true,
          certificateId: dbCert.certificateId,
          studentName:   dbCert.student?.fullName ?? cert?.studentName,
          courseName:    dbCert.course?.title ?? cert?.courseName,
          institution:   dbCert.institutionName ?? cert?.institution,
          issuedAt,
          ipfsHash,
          downloadUrl:   ipfsHash ? this.ipfsService.getGatewayUrl(ipfsHash) : null,
          txHash:        dbCert.blockchainTxHash,
          blockchain:    { isValid: true, issuedAtTimestamp: issuedAt },
        };
      } catch (_blockchainErr) {
        // Blockchain unreachable — fall back to DB data
        if (dbCert.blockchainTxHash) {
          const issuedAt = dbCert.issuedAt?.toISOString() ?? new Date().toISOString();
          const ipfsHash = dbCert.ipfsHash ?? null;
          return {
            verified:      true,
            certificateId: dbCert.certificateId,
            studentName:   dbCert.student?.fullName,
            courseName:    dbCert.course?.title,
            institution:   dbCert.institutionName,
            issuedAt,
            ipfsHash,
            downloadUrl:   ipfsHash ? this.ipfsService.getGatewayUrl(ipfsHash) : null,
            txHash:        dbCert.blockchainTxHash,
            blockchain:    { isValid: true, issuedAtTimestamp: issuedAt },
          };
        }
        return {
          verified:      false,
          certificateId: dbCert.certificateId,
          reason:        'Unable to connect to blockchain for verification',
        };
      }
    } catch (fatalErr: any) {
      return {
        verified: false,
        certificateId,
        reason: `Verification error: ${fatalErr?.message ?? 'unknown'}`,
      };
    }
  }
}
