import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Enrollment, EnrollmentStatus } from './entities/enrollment.entity';
import { CoursesService } from '../courses/courses.service';

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectRepository(Enrollment) private readonly enrollRepo: Repository<Enrollment>,
    private readonly coursesService: CoursesService,
  ) {}

  async enroll(studentId: string, courseId: string): Promise<Enrollment> {
    // Validate course exists and is published
    const course = await this.coursesService.findOne(courseId);
    if (!course.isPublished) throw new NotFoundException('Course not available for enrollment');

    // Idempotency: check if already enrolled
    const existing = await this.enrollRepo.findOne({ where: { studentId, courseId } });
    if (existing) {
      if (existing.status === EnrollmentStatus.CANCELLED) {
        existing.status = EnrollmentStatus.ACTIVE;
        return this.enrollRepo.save(existing);
      }
      throw new ConflictException('Already enrolled in this course');
    }

    const enrollment = this.enrollRepo.create({ studentId, courseId });
    return this.enrollRepo.save(enrollment);
  }

  async getMyEnrollments(studentId: string): Promise<Enrollment[]> {
    return this.enrollRepo.find({
      where: { studentId },
      relations: ['course'],
      order: { enrolledAt: 'DESC' },
    });
  }

  async findByStudentAndCourse(studentId: string, courseId: string): Promise<Enrollment | null> {
    return this.enrollRepo.findOne({ where: { studentId, courseId } });
  }

  async markCompleted(enrollmentId: string): Promise<Enrollment> {
    const enroll = await this.enrollRepo.findOne({ where: { id: enrollmentId } });
    if (!enroll) throw new NotFoundException('Enrollment not found');
    enroll.status = EnrollmentStatus.COMPLETED;
    enroll.completedAt = new Date();
    return this.enrollRepo.save(enroll);
  }

  async cancel(studentId: string, courseId: string): Promise<void> {
    const enroll = await this.enrollRepo.findOne({ where: { studentId, courseId } });
    if (!enroll) throw new NotFoundException('Enrollment not found');
    enroll.status = EnrollmentStatus.CANCELLED;
    await this.enrollRepo.save(enroll);
  }
}
