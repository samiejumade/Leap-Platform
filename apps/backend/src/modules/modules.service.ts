import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Module } from './entities/module.entity';
import { Chapter, ChapterContentType } from './entities/chapter.entity';
import { ChapterProgress } from './entities/chapter-progress.entity';
import { EnrollmentsService } from '../enrollments/enrollments.service';

@Injectable()
export class ModulesService {
  private readonly logger = new Logger(ModulesService.name);

  constructor(
    @InjectRepository(Module)       private readonly moduleRepo:   Repository<Module>,
    @InjectRepository(Chapter)      private readonly chapterRepo:  Repository<Chapter>,
    @InjectRepository(ChapterProgress) private readonly progressRepo: Repository<ChapterProgress>,
    private readonly enrollmentsService: EnrollmentsService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ─── Course modules with enrollment progress ──────────────────────────────

  async getModulesByCourse(courseId: string, studentId?: string): Promise<any[]> {
    const modules = await this.moduleRepo.find({
      where: { courseId, isPublished: true },
      order: { orderIndex: 'ASC' },
    });

    if (!studentId) return modules.map(m => ({ ...m, progress: null }));

    const enrollment = await this.enrollmentsService.findByStudentAndCourse(studentId, courseId).catch(() => null);
    if (!enrollment) return modules.map(m => ({ ...m, progress: null }));

    return Promise.all(modules.map(m => this.getModuleWithProgress(m, enrollment.id)));
  }

  async getModuleWithProgress(module: Module, enrollmentId: string): Promise<any> {
    const chapters = await this.chapterRepo.find({
      where: { moduleId: module.id, isPublished: true },
      order: { orderIndex: 'ASC' },
    });

    const progressRecords = await this.progressRepo.find({
      where: { enrollmentId },
    });
    const completedIds = new Set(progressRecords.filter(p => p.isCompleted).map(p => p.chapterId));

    const completedCount = chapters.filter(c => completedIds.has(c.id)).length;
    const pct = chapters.length ? Math.round((completedCount / chapters.length) * 100) : 0;

    const chaptersWithProgress = chapters.map(ch => {
      const prog = progressRecords.find(p => p.chapterId === ch.id);
      return {
        ...ch,
        quizQuestions: undefined, // hide correct answers from list view
        isCompleted:  prog?.isCompleted ?? false,
        quizScore:    prog?.quizScore,
        quizPassed:   prog?.quizPassed,
      };
    });

    return {
      ...module,
      chapters:       chaptersWithProgress,
      completedCount,
      totalChapters:  chapters.length,
      progressPct:    pct,
      isCompleted:    pct === 100,
    };
  }

  // ─── Get single chapter (with quiz questions) ─────────────────────────────

  async getChapter(chapterId: string, enrollmentId?: string): Promise<any> {
    const chapter = await this.chapterRepo.findOne({ where: { id: chapterId } });
    if (!chapter) throw new NotFoundException('Chapter not found');

    let progress = null;
    if (enrollmentId) {
      progress = await this.progressRepo.findOne({
        where: { chapterId, enrollmentId },
      });
    }

    // For quiz chapters, hide correct answers if not yet passed
    const quizForStudent = chapter.contentType === ChapterContentType.QUIZ && chapter.quizQuestions
      ? chapter.quizQuestions.map(q => ({
          question: q.question,
          options:  q.options,
          // Only reveal correct answer + explanation if already passed
          ...(progress?.quizPassed ? { correct: q.correct, explanation: q.explanation } : {}),
        }))
      : chapter.quizQuestions;

    return { ...chapter, quizQuestions: quizForStudent, progress };
  }

  // ─── Mark a video/article/ppt chapter as complete ────────────────────────

  async completeChapter(
    studentId:    string,
    chapterId:    string,
    timeSpentSecs?: number,
  ) {
    const chapter = await this.chapterRepo.findOne({ where: { id: chapterId } });
    if (!chapter) throw new NotFoundException('Chapter not found');

    // Find enrollment
    const module = await this.moduleRepo.findOne({ where: { id: chapter.moduleId } });
    const enrollment = await this.enrollmentsService
      .findByStudentAndCourse(studentId, module.courseId).catch(() => null);
    if (!enrollment) throw new BadRequestException('Not enrolled in this course');

    const existing = await this.progressRepo.findOne({
      where: { enrollmentId: enrollment.id, chapterId },
    });

    if (existing?.isCompleted) {
      return { alreadyCompleted: true, progress: existing };
    }

    const prog = existing ?? this.progressRepo.create({ enrollmentId: enrollment.id, chapterId });
    prog.isCompleted  = true;
    prog.completedAt  = new Date();
    prog.timeSpentSecs = (prog.timeSpentSecs ?? 0) + (timeSpentSecs ?? 0);
    await this.progressRepo.save(prog);

    // Check if module is now complete
    await this.checkModuleCompletion(studentId, module, enrollment.id);

    return { success: true, progress: prog };
  }

  // ─── Submit quiz answers ──────────────────────────────────────────────────

  async submitQuiz(
    studentId:  string,
    chapterId:  string,
    answers:    string[], // array of selected option strings, one per question
  ) {
    const chapter = await this.chapterRepo.findOne({ where: { id: chapterId } });
    if (!chapter || chapter.contentType !== ChapterContentType.QUIZ) {
      throw new BadRequestException('This chapter is not a quiz');
    }
    if (!chapter.quizQuestions?.length) {
      throw new BadRequestException('No quiz questions configured');
    }

    const module     = await this.moduleRepo.findOne({ where: { id: chapter.moduleId } });
    const enrollment = await this.enrollmentsService
      .findByStudentAndCourse(studentId, module.courseId).catch(() => null);
    if (!enrollment) throw new BadRequestException('Not enrolled in this course');

    // Score the quiz
    let correct = 0;
    const results = chapter.quizQuestions.map((q, i) => {
      const isCorrect = answers[i] === q.correct;
      if (isCorrect) correct++;
      return {
        question:      q.question,
        yourAnswer:    answers[i],
        correctAnswer: q.correct,
        explanation:   q.explanation,
        isCorrect,
      };
    });

    const score  = Math.round((correct / chapter.quizQuestions.length) * 100);
    const passed = score >= module.passingScore;

    // Save progress
    const existing = await this.progressRepo.findOne({
      where: { enrollmentId: enrollment.id, chapterId },
    });
    const prog = existing ?? this.progressRepo.create({ enrollmentId: enrollment.id, chapterId });
    prog.quizScore  = score;
    prog.quizPassed = passed;
    prog.isCompleted = passed;
    if (passed && !prog.completedAt) prog.completedAt = new Date();
    await this.progressRepo.save(prog);

    if (passed) {
      await this.checkModuleCompletion(studentId, module, enrollment.id);
    }

    return { score, passed, results, passingScore: module.passingScore };
  }

  // ─── Check if all chapters in a module are complete ──────────────────────

  private async checkModuleCompletion(studentId: string, module: Module, enrollmentId: string) {
    const chapters = await this.chapterRepo.find({
      where: { moduleId: module.id, isPublished: true },
    });
    const completedCount = await this.progressRepo.count({
      where: { enrollmentId, isCompleted: true },
    });

    // Check all chapters in this module are done
    const allChapterIds = new Set(chapters.map(c => c.id));
    const completedProgress = await this.progressRepo.find({
      where: { enrollmentId, isCompleted: true },
    });
    const completedInModule = completedProgress.filter(p => allChapterIds.has(p.chapterId)).length;

    if (completedInModule >= chapters.length) {
      this.logger.log(`Module ${module.id} completed by student ${studentId}!`);
      this.eventEmitter.emit('module.completed', {
        studentId,
        moduleId:     module.id,
        courseId:     module.courseId,
        enrollmentId,
        moduleName:   module.title,
      });
    }
  }

  // ─── Admin CRUD ───────────────────────────────────────────────────────────

  async createModule(courseId: string, dto: Partial<Module>): Promise<Module> {
    const count = await this.moduleRepo.count({ where: { courseId } });
    const mod = this.moduleRepo.create({ ...dto, courseId, orderIndex: count + 1 });
    return this.moduleRepo.save(mod);
  }

  async updateModule(moduleId: string, dto: Partial<Module>): Promise<Module> {
    const mod = await this.moduleRepo.findOne({ where: { id: moduleId } });
    if (!mod) throw new NotFoundException('Module not found');
    Object.assign(mod, dto);
    return this.moduleRepo.save(mod);
  }

  async createChapter(moduleId: string, dto: Partial<Chapter>): Promise<Chapter> {
    const count = await this.chapterRepo.count({ where: { moduleId } });
    const ch = this.chapterRepo.create({ ...dto, moduleId, orderIndex: count + 1 });
    return this.chapterRepo.save(ch);
  }

  async updateChapter(chapterId: string, dto: Partial<Chapter>): Promise<Chapter> {
    const ch = await this.chapterRepo.findOne({ where: { id: chapterId } });
    if (!ch) throw new NotFoundException('Chapter not found');
    Object.assign(ch, dto);
    return this.chapterRepo.save(ch);
  }

  async deleteChapter(chapterId: string): Promise<void> {
    await this.chapterRepo.delete(chapterId);
  }

  async deleteModule(moduleId: string): Promise<void> {
    await this.moduleRepo.delete(moduleId);
  }

  // ─── Admin analytics: per-student progress breakdown ─────────────────────

  async getCourseAnalytics(courseId: string): Promise<any> {
    const modules = await this.moduleRepo.find({
      where: { courseId },
      order: { orderIndex: 'ASC' },
    });

    const moduleStats = await Promise.all(modules.map(async m => {
      const chapters  = await this.chapterRepo.find({ where: { moduleId: m.id } });
      const totalEnrolled = await this.progressRepo.query(
        `SELECT COUNT(DISTINCT enrollment_id) as n FROM chapter_progress
         WHERE chapter_id = ANY($1)`,
        [chapters.map(c => c.id)],
      );
      const completed = await this.progressRepo.query(
        `SELECT COUNT(DISTINCT enrollment_id) as n FROM chapter_progress
         WHERE chapter_id = ANY($1) AND is_completed = true`,
        [chapters.map(c => c.id)],
      );
      return {
        moduleId:    m.id,
        title:       m.title,
        orderIndex:  m.orderIndex,
        totalChapters: chapters.length,
        studentsStarted:   parseInt(totalEnrolled[0]?.n ?? '0'),
        studentsCompleted: parseInt(completed[0]?.n ?? '0'),
      };
    }));

    return moduleStats;
  }
}
