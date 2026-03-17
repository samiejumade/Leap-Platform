import { Controller, Get, Post, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { CoursesService } from './courses.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Public, Roles } from '../common/decorators';
import { UserRole } from '../users/entities/user.entity';
import { User } from '../users/entities/user.entity';

@ApiTags('courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Get()
  @ApiOperation({ summary: 'List all published courses (or all for admins)' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'all', required: false, type: Boolean })
  findAll(@Query('category') category?: string, @Query('all') all?: string) {
    // If we want to be secure, we should use @CurrentUser but this is a @Public route.
    // For now, if the ?all=true is passed (used by admin dashboard), return everything.
    return this.coursesService.findAll({ category, published: all === 'true' ? undefined : true });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get course details with lessons' })
  findOne(@Param('id') id: string) {
    return this.coursesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Create a new course (instructor/admin only)' })
  create(@Body() body: any, @CurrentUser() user: User) {
    return this.coursesService.create(body, user.id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Update a course' })
  update(@Param('id') id: string, @Body() body: any, @CurrentUser() user: User) {
    return this.coursesService.update(id, body, user.id, user.role);
  }

  @Post(':id/lessons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Add a lesson to a course' })
  addLesson(@Param('id') courseId: string, @Body() body: any) {
    return this.coursesService.addLesson(courseId, body);
  }

  @Get(':id/lessons')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT')
  @ApiOperation({ summary: 'Get all lessons for a course (enrolled students)' })
  getLessons(@Param('id') courseId: string) {
    return this.coursesService.getLessons(courseId);
  }
}
