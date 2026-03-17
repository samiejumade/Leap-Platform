import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { CertificatesService } from './certificates.service';

export interface IssuanceJobData {
  certificateId: string;
  studentId: string;
  courseId: string;
  score: number;
}

@Processor('issuance', { concurrency: 1 }) // Crucial: Process 1 at a time to prevent nonce collisions
export class IssuanceProcessor extends WorkerHost {
  private readonly logger = new Logger(IssuanceProcessor.name);

  constructor(private readonly certificatesService: CertificatesService) {
    super();
  }

  async process(job: Job<IssuanceJobData, any, string>): Promise<any> {
    this.logger.log(`Processing issuance job ${job.id} for cert ${job.data.certificateId}`);
    
    try {
      const result = await this.certificatesService.generateAndIssueCertificate(
        job.data.certificateId,
        job.data.studentId,
        job.data.courseId,
        job.data.score,
      );
      this.logger.log(`Successfully completed issuance job ${job.id}`);
      return result;
    } catch (error) {
      this.logger.error(`Failed to process issuance job ${job.id}: ${error.message}`, error.stack);
      throw error; // Will be automatically retried by BullMQ based on queue settings
    }
  }
}
