import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('courses')
export class Course {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 500 })
  title: string;

  @Column({ unique: true, length: 500 })
  slug: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ name: 'instructor_id' })
  instructorId: string;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'instructor_id' })
  instructor: User;

  @Column({ nullable: true })
  category: string;

  @Column({ nullable: true, default: 'beginner' })
  difficulty: string;

  @Column({ name: 'thumbnail_url', nullable: true })
  thumbnailUrl: string;

  @Column({ name: 'duration_hours', default: 0 })
  durationHours: number;

  @Column({ name: 'completion_rules', type: 'jsonb', default: { min_lesson_pct: 100, require_exam: true, min_exam_score: 70 } })
  completionRules: Record<string, any>;

  @Column({ name: 'is_published', default: false })
  isPublished: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  price: number;

  @OneToMany(() => Lesson, (l) => l.course, { cascade: true })
  lessons: Lesson[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity('lessons')
export class Lesson {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'course_id' })
  courseId: string;

  @ManyToOne(() => Course, (c) => c.lessons, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @Column({ length: 500 })
  title: string;

  @Column({ name: 'content_type', default: 'video' })
  contentType: string;

  @Column({ name: 'content_url', nullable: true })
  contentUrl: string;

  @Column({ nullable: true, type: 'text' })
  description: string;

  @Column({ name: 'duration_minutes', default: 0 })
  durationMinutes: number;

  @Column({ name: 'order_index' })
  orderIndex: number;

  @Column({ name: 'is_required', default: true })
  isRequired: boolean;

  @Column({ name: 'is_published', default: true })
  isPublished: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
