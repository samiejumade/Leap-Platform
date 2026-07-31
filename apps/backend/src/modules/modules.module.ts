import { Module as NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModulesService }    from './modules.service';
import { ModulesController } from './modules.controller';
import { Module }            from './entities/module.entity';
import { Chapter }           from './entities/chapter.entity';
import { ChapterProgress }   from './entities/chapter-progress.entity';
import { EnrollmentsModule } from '../enrollments/enrollments.module';

@NestModule({
  imports: [
    TypeOrmModule.forFeature([Module, Chapter, ChapterProgress]),
    EnrollmentsModule,
  ],
  controllers: [ModulesController],
  providers:   [ModulesService],
  exports:     [ModulesService],
})
export class ModulesModule {}
