import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Exam, ExamQuestion, ExamResult } from './entities/exam.entity';
import { EnrollmentsService } from '../enrollments/enrollments.service';

@Injectable()
export class ExamsService {
  constructor(
    @InjectRepository(Exam)         private readonly examRepo:     Repository<Exam>,
    @InjectRepository(ExamQuestion) private readonly questionRepo:  Repository<ExamQuestion>,
    @InjectRepository(ExamResult)   private readonly resultRepo:    Repository<ExamResult>,
    private readonly enrollmentsService: EnrollmentsService,
    private readonly eventEmitter:   EventEmitter2,
  ) {}

  async getExamByCourse(courseId: string): Promise<Exam> {
    const exam = await this.examRepo.findOne({ where: { courseId }, relations: ['questions'] });
    if (!exam) throw new NotFoundException('No exam found for this course');
    // Strip correct answers for student view
    const safeExam = { ...exam, questions: exam.questions.map(({ correctAnswer, ...q }) => q) };
    return safeExam as Exam;
  }

  async createExam(courseId: string, data: any): Promise<Exam> {
    const { questions, ...examData } = data;
    const exam = this.examRepo.create({ ...examData, courseId } as Partial<Exam>);
    const savedExam = await this.examRepo.save(exam) as Exam;

    if (questions && Array.isArray(questions)) {
      const questionEntities = questions.map((q: any) =>
        this.questionRepo.create({ ...q, examId: savedExam.id } as Partial<ExamQuestion>),
      );
      await this.questionRepo.save(questionEntities);
    }

    return this.examRepo.findOne({ where: { id: savedExam.id }, relations: ['questions'] }) as Promise<Exam>;
  }

  async addQuestion(examId: string, data: Partial<ExamQuestion>): Promise<ExamQuestion> {
    const exam = await this.examRepo.findOne({ where: { id: examId } });
    if (!exam) throw new NotFoundException('Exam not found');
    const question = this.questionRepo.create({ ...data, examId });
    return this.questionRepo.save(question);
  }

  /**
   * Submit exam answers.
   * Auto-grades the submission and emits course.completed event if passed.
   */
  async submitExam(
    studentId: string,
    courseId:   string,
    answers:    Record<string, string>,
  ): Promise<ExamResult> {
    // 1. Load exam with correct answers
    const exam = await this.examRepo.findOne({ where: { courseId }, relations: ['questions'] });
    if (!exam) throw new NotFoundException('No exam for this course');

    // 2. Verify enrollment
    const enrollment = await this.enrollmentsService.findByStudentAndCourse(studentId, courseId);
    if (!enrollment) throw new BadRequestException('Not enrolled in this course');

    // 3. Check attempt count
    const attemptCount = await this.resultRepo.count({ where: { examId: exam.id, studentId } });
    if (attemptCount >= exam.maxAttempts) {
      throw new ForbiddenException(`Maximum attempts (${exam.maxAttempts}) reached`);
    }

    // 4. Auto-grade
    let earnedPoints = 0;
    let totalPoints = 0;
    for (const question of exam.questions) {
      totalPoints += question.points;
      if (answers[question.id] === question.correctAnswer) {
        earnedPoints += question.points;
      }
    }
    const score = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
    const passed = score >= exam.passingScore;

    // 5. Save result
    const result = this.resultRepo.create({
      examId:        exam.id,
      enrollmentId:  enrollment.id,
      studentId,
      answers,
      score,
      passed,
      attemptNumber: attemptCount + 1,
    });
    const saved = await this.resultRepo.save(result);

    // 6. If passed → emit course.completed event (Certificate Service listens and issues synchronously)
    if (passed) {
      await this.eventEmitter.emitAsync('exam.passed', {
        studentId,
        courseId,
        enrollmentId: enrollment.id,
        score,
      });
    }

    return saved;
  }

  async getResults(studentId: string, courseId: string): Promise<ExamResult[]> {
    const exam = await this.examRepo.findOne({ where: { courseId } });
    if (!exam) return [];
    return this.resultRepo.find({ where: { examId: exam.id, studentId }, order: { attemptNumber: 'ASC' } });
  }
}
