import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { BullModule } from '@nestjs/bullmq';

import { AuthModule }         from './auth/auth.module';
import { UsersModule }        from './users/users.module';
import { CoursesModule }      from './courses/courses.module';
import { EnrollmentsModule }  from './enrollments/enrollments.module';
import { ProgressModule }     from './progress/progress.module';
import { ExamsModule }        from './exams/exams.module';
import { CertificatesModule } from './certificates/certificates.module';
import { BlockchainModule }   from './blockchain/blockchain.module';
import { IpfsModule }         from './ipfs/ipfs.module';
import { VerificationModule } from './verification/verification.module';
import { ModulesModule }      from './modules/modules.module';

// Entities
import { User }            from './users/entities/user.entity';
import { Course }          from './courses/entities/course.entity';
import { Lesson }          from './courses/entities/course.entity';
import { Enrollment }      from './enrollments/entities/enrollment.entity';
import { LessonProgress }  from './progress/entities/lesson-progress.entity';
import { Exam }            from './exams/entities/exam.entity';
import { ExamQuestion }    from './exams/entities/exam.entity';
import { ExamResult }      from './exams/entities/exam.entity';
import { Certificate }     from './certificates/entities/certificate.entity';
import { Module as CourseModule } from './modules/entities/module.entity';
import { Chapter }         from './modules/entities/chapter.entity';
import { ChapterProgress } from './modules/entities/chapter-progress.entity';

@Module({
  imports: [
    // ── Configuration ──────────────────────────────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),

    // ── Database ───────────────────────────────────────────────────────────────
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host:     config.get('DATABASE_HOST', 'localhost'),
        port:     config.get<number>('DATABASE_PORT', 5432),
        username: config.get('DATABASE_USER', 'postgres'),
        password: config.get('DATABASE_PASSWORD', 'postgres'),
        database: config.get('DATABASE_NAME', 'metalearn'),
        entities:     [User, Course, Lesson, Enrollment, LessonProgress, Exam, ExamQuestion, ExamResult, Certificate, CourseModule, Chapter, ChapterProgress],
        synchronize:  false, // Disabled to prevent conflict with schema.sql
        logging:      config.get('NODE_ENV') === 'development',
        ssl:  config.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
      }),
    }),

    // ── Rate Limiting ──────────────────────────────────────────────────────────
    ThrottlerModule.forRoot([
      { name: 'short',  ttl: 1000,   limit: 10  },
      { name: 'medium', ttl: 10000,  limit: 50  },
      { name: 'long',   ttl: 60000,  limit: 200 },
    ]),

    // ── Bull Queue (Redis) ─────────────────────────────────────────────────────
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
        },
      }),
    }),

    // ── Event Emitter (in-process events) ─────────────────────────────────────
    EventEmitterModule.forRoot({ wildcard: false, delimiter: '.', global: true }),

    // ── Feature Modules ────────────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    EnrollmentsModule,
    CoursesModule,
    ProgressModule,
    ExamsModule,
    CertificatesModule,
    BlockchainModule,
    IpfsModule,
    VerificationModule,
    ModulesModule,
  ],
})
export class AppModule {}
