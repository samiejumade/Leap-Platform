import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { LessonProgress } from './entities/lesson-progress.entity';
import { EnrollmentsService } from '../enrollments/enrollments.service';
import { CoursesService } from '../courses/courses.service';

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(LessonProgress) private readonly progressRepo: Repository<LessonProgress>,
    private readonly enrollmentsService: EnrollmentsService,
    private readonly coursesService: CoursesService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Mark a lesson as complete for the authenticated student.
   * After completing, checks if the course completion threshold is met.
   */
  async completeLesson(
    studentId: string,
    lessonId: string,
    timeSpentSeconds = 0,
  ): Promise<{ progress: LessonProgress; completionPct: number }> {
    // 1. Load lesson to get courseId
    const lesson = await this.coursesService.findLesson(lessonId);

    // 2. Verify enrollment
    const enrollment = await this.enrollmentsService.findByStudentAndCourse(studentId, lesson.courseId);
    if (!enrollment) throw new BadRequestException('Not enrolled in this course');

    // 3. Upsert progress record (idempotent)
    let progress = await this.progressRepo.findOne({
      where: { enrollmentId: enrollment.id, lessonId },
    });

    if (!progress) {
      progress = this.progressRepo.create({
        enrollmentId: enrollment.id,
        lessonId,
        isCompleted: false,
        timeSpentSeconds: 0,
      });
    }

    if (!progress.isCompleted) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
    }
    progress.timeSpentSeconds = (progress.timeSpentSeconds || 0) + (timeSpentSeconds || 0);
    await this.progressRepo.save(progress);

    // 4. Calculate completion percentage
    const completionPct = await this.calculateCompletionPct(enrollment.id, lesson.courseId);

    // 5. Emit progress event (Completion Service listens)
    this.eventEmitter.emit('progress.updated', {
      studentId, courseId: lesson.courseId, lessonId, enrollmentId: enrollment.id, completionPct,
    });

    return { progress, completionPct };
  }

  async getProgress(studentId: string, courseId: string): Promise<any[]> {
    try {
      const enrollment = await this.enrollmentsService.findByStudentAndCourse(studentId, courseId);
      if (!enrollment) return [];
      const progressRecords = await this.progressRepo.find({
        where: { enrollmentId: enrollment.id },
      });
      return progressRecords.map(p => ({
        lessonId:    p.lessonId,
        isCompleted: p.isCompleted,
        completedAt: p.completedAt,
        timeSpentSeconds: p.timeSpentSeconds,
      }));
    } catch (_err) {
      return [];
    }
  }

  private async calculateCompletionPct(enrollmentId: string, courseId: string): Promise<number> {
    const lessons = await this.coursesService.getLessons(courseId);
    if (lessons.length === 0) return 0;

    const completed = await this.progressRepo.count({
      where: { enrollmentId, isCompleted: true },
    });
    return Math.round((completed / lessons.length) * 100);
  }
}
