import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProgressService }    from './progress.service';
import { ProgressController } from './progress.controller';
import { LessonProgress }     from './entities/lesson-progress.entity';
import { EnrollmentsModule }  from '../enrollments/enrollments.module';
import { CoursesModule }      from '../courses/courses.module';

@Module({
  imports: [TypeOrmModule.forFeature([LessonProgress]), EnrollmentsModule, CoursesModule],
  controllers: [ProgressController],
  providers:   [ProgressService],
  exports:     [ProgressService],
})
export class ProgressModule {}
