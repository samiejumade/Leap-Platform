import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course, Lesson } from './entities/course.entity';
import { UserRole } from '../users/entities/user.entity';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course) private readonly courseRepo: Repository<Course>,
    @InjectRepository(Lesson) private readonly lessonRepo: Repository<Lesson>,
  ) {}

  async findAll(query?: { category?: string; published?: boolean }): Promise<Course[]> {
    const qb = this.courseRepo.createQueryBuilder('c')
      .leftJoinAndSelect('c.lessons', 'l')
      .where('c.is_published = :pub', { pub: query?.published ?? true });
    if (query?.category) qb.andWhere('c.category = :cat', { cat: query.category });
    return qb.orderBy('c.created_at', 'DESC').getMany();
  }

  async findOne(id: string): Promise<Course> {
    const course = await this.courseRepo.findOne({ where: { id }, relations: ['lessons', 'instructor'] });
    if (!course) throw new NotFoundException('Course not found');
    return course;
  }

  async create(data: Partial<Course>, instructorId: string): Promise<Course> {
    const slug = data.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();
    const course = this.courseRepo.create({ ...data, slug, instructorId });
    return this.courseRepo.save(course);
  }

  async update(id: string, data: Partial<Course>, requesterId: string, requesterRole: UserRole): Promise<Course> {
    const course = await this.findOne(id);
    if (course.instructorId !== requesterId && requesterRole !== UserRole.ADMIN) {
      throw new ForbiddenException('You can only edit your own courses');
    }
    Object.assign(course, data);
    return this.courseRepo.save(course);
  }

  async addLesson(courseId: string, data: Partial<Lesson>): Promise<Lesson> {
    await this.findOne(courseId);
    const lesson = this.lessonRepo.create({ ...data, courseId });
    return this.lessonRepo.save(lesson);
  }

  async findLesson(lessonId: string): Promise<Lesson> {
    const lesson = await this.lessonRepo.findOne({ where: { id: lessonId }, relations: ['course'] });
    if (!lesson) throw new NotFoundException('Lesson not found');
    return lesson;
  }

  async getLessons(courseId: string): Promise<Lesson[]> {
    return this.lessonRepo.find({ where: { courseId }, order: { orderIndex: 'ASC' } });
  }
}
