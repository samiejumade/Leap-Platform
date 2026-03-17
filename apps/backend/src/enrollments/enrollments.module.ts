import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnrollmentsService }    from './enrollments.service';
import { EnrollmentsController } from './enrollments.controller';
import { Enrollment }            from './entities/enrollment.entity';
import { CoursesModule }         from '../courses/courses.module';

@Module({
  imports: [TypeOrmModule.forFeature([Enrollment]), CoursesModule],
  controllers: [EnrollmentsController],
  providers:   [EnrollmentsService],
  exports:     [EnrollmentsService, TypeOrmModule],
})
export class EnrollmentsModule {}
