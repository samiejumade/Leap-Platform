import {
  Entity, PrimaryGeneratedColumn, Column, ManyToOne,
  CreateDateColumn, JoinColumn,
} from 'typeorm';
import { Module } from './module.entity';

export enum ChapterContentType {
  VIDEO   = 'video',
  ARTICLE = 'article',
  PPT     = 'ppt',
  QUIZ    = 'quiz',
}

@Entity('chapters')
export class Chapter {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'module_id' })
  moduleId: string;

  @ManyToOne(() => Module)
  @JoinColumn({ name: 'module_id' })
  module: Module;

  @Column({ length: 500 })
  title: string;

  @Column({
    name: 'content_type',
    type: 'enum',
    enum: ChapterContentType,
    default: ChapterContentType.VIDEO,
  })
  contentType: ChapterContentType;

  // Video
  @Column({ name: 'video_url', nullable: true })
  videoUrl: string;

  @Column({ name: 'video_duration', default: 0 })
  videoDuration: number;

  // Article / PPT
  @Column({ name: 'article_content', type: 'text', nullable: true })
  articleContent: string;

  @Column({ name: 'ppt_url', nullable: true })
  pptUrl: string;

  // Quiz (JSONB array of questions)
  @Column({ name: 'quiz_questions', type: 'jsonb', nullable: true })
  quizQuestions: Array<{
    question: string;
    options: string[];
    correct: string;
    explanation: string;
  }>;

  @Column({ name: 'order_index', default: 1 })
  orderIndex: number;

  @Column({ name: 'duration_minutes', default: 0 })
  durationMinutes: number;

  @Column({ name: 'is_free_preview', default: false })
  isFreePreview: boolean;

  @Column({ name: 'is_published', default: true })
  isPublished: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
