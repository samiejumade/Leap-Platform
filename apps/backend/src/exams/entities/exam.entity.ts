import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { Course }      from '../../courses/entities/course.entity';
import { Enrollment }  from '../../enrollments/entities/enrollment.entity';
import { User }        from '../../users/entities/user.entity';

@Entity('exams')
export class Exam {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'course_id', unique: true }) courseId: string;
  @ManyToOne(() => Course) @JoinColumn({ name: 'course_id' }) course: Course;
  @Column({ length: 500 }) title: string;
  @Column({ nullable: true, type: 'text' }) description: string;
  @Column({ name: 'passing_score', default: 70 }) passingScore: number;
  @Column({ name: 'max_attempts', default: 3 }) maxAttempts: number;
  @Column({ name: 'time_limit_minutes', nullable: true }) timeLimitMinutes: number;
  @OneToMany(() => ExamQuestion, (q) => q.exam, { cascade: true, eager: true }) questions: ExamQuestion[];
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}

@Entity('exam_questions')
export class ExamQuestion {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'exam_id' }) examId: string;
  @ManyToOne(() => Exam, (e) => e.questions, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'exam_id' }) exam: Exam;
  @Column({ name: 'question_text', type: 'text' }) questionText: string;
  @Column({ type: 'jsonb' }) options: Array<{ id: string; text: string }>;
  @Column({ name: 'correct_answer' }) correctAnswer: string;
  @Column({ default: 1 }) points: number;
  @Column({ name: 'order_index' }) orderIndex: number;
}

@Entity('exam_results')
export class ExamResult {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'exam_id' }) examId: string;
  @ManyToOne(() => Exam) @JoinColumn({ name: 'exam_id' }) exam: Exam;
  @Column({ name: 'enrollment_id' }) enrollmentId: string;
  @ManyToOne(() => Enrollment) @JoinColumn({ name: 'enrollment_id' }) enrollment: Enrollment;
  @Column({ name: 'student_id' }) studentId: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'student_id' }) student: User;
  @Column({ type: 'jsonb' }) answers: Record<string, string>;
  @Column() score: number;
  @Column() passed: boolean;
  @Column({ name: 'attempt_number', default: 1 }) attemptNumber: number;
  @CreateDateColumn({ name: 'completed_at' }) completedAt: Date;
}
