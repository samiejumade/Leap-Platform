import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesService }    from './courses.service';
import { CoursesController } from './courses.controller';
import { Course }            from './entities/course.entity';
import { Lesson }            from './entities/course.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Course, Lesson])],
  controllers: [CoursesController],
  providers:   [CoursesService],
  exports:     [CoursesService, TypeOrmModule],
})
export class CoursesModule {}
