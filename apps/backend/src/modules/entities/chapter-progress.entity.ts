import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  CreateDateColumn, JoinColumn, Unique,
} from 'typeorm';
import { Chapter } from './chapter.entity';
import { Enrollment } from '../../enrollments/entities/enrollment.entity';

@Entity('chapter_progress')
@Unique(['enrollmentId', 'chapterId'])
export class ChapterProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'enrollment_id' })
  enrollmentId: string;

  @ManyToOne(() => Enrollment)
  @JoinColumn({ name: 'enrollment_id' })
  enrollment: Enrollment;

  @Column({ name: 'chapter_id' })
  chapterId: string;

  @ManyToOne(() => Chapter)
  @JoinColumn({ name: 'chapter_id' })
  chapter: Chapter;

  @Column({ name: 'is_completed', default: false })
  isCompleted: boolean;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date;

  @Column({ name: 'time_spent_secs', default: 0 })
  timeSpentSecs: number;

  @Column({ name: 'quiz_score', nullable: true })
  quizScore: number;

  @Column({ name: 'quiz_passed', nullable: true })
  quizPassed: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
