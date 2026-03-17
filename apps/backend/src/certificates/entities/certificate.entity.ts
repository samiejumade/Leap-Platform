import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User }       from '../../users/entities/user.entity';
import { Course }     from '../../courses/entities/course.entity';
import { Enrollment } from '../../enrollments/entities/enrollment.entity';

export enum CertStatus { PENDING = 'pending', GENERATING = 'generating', ISSUED = 'issued', FAILED = 'failed', REVOKED = 'revoked' }

@Entity('certificates')
export class Certificate {
  @PrimaryGeneratedColumn('uuid') id: string;

  @Column({ name: 'certificate_id', unique: true })
  certificateId: string;  // CERT-{YEAR}-{NANOID}

  @Column({ name: 'student_id' })
  studentId: string;

  @ManyToOne(() => User) @JoinColumn({ name: 'student_id' })
  student: User;

  @Column({ name: 'course_id' })
  courseId: string;

  @ManyToOne(() => Course) @JoinColumn({ name: 'course_id' })
  course: Course;

  @Column({ name: 'enrollment_id', unique: true })
  enrollmentId: string;

  @ManyToOne(() => Enrollment) @JoinColumn({ name: 'enrollment_id' })
  enrollment: Enrollment;

  @Column({ name: 'institution_name', default: 'MetaLearn Academy' })
  institutionName: string;

  @Column({ name: 'ipfs_hash', nullable: true })
  ipfsHash: string;

  @Column({ name: 'blockchain_tx_hash', nullable: true })
  blockchainTxHash: string;

  @Column({ name: 'blockchain_block_num', nullable: true, type: 'bigint' })
  blockchainBlockNum: number;

  @Column({ type: 'enum', enum: CertStatus, default: CertStatus.PENDING })
  status: CertStatus;

  @Column({ name: 'issued_at', nullable: true })
  issuedAt: Date;

  @Column({ name: 'expires_at', nullable: true })
  expiresAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}
