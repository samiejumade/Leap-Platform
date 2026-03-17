import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamsService }    from './exams.service';
import { ExamsController } from './exams.controller';
import { Exam }            from './entities/exam.entity';
import { ExamQuestion }    from './entities/exam.entity';
import { ExamResult }      from './entities/exam.entity';
import { EnrollmentsModule } from '../enrollments/enrollments.module';

@Module({
  imports: [TypeOrmModule.forFeature([Exam, ExamQuestion, ExamResult]), EnrollmentsModule],
  controllers: [ExamsController],
  providers:   [ExamsService],
  exports:     [ExamsService, TypeOrmModule],
})
export class ExamsModule {}
