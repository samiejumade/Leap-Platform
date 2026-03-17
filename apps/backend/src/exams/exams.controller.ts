import { Controller, Post, Get, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ExamsService } from './exams.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Roles } from '../common/decorators';
import { User, UserRole } from '../users/entities/user.entity';

@ApiTags('exams')
@Controller('courses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Get(':id/exam')
  @ApiOperation({ summary: 'Get the exam for a course (without answers)' })
  getExam(@Param('id') courseId: string) {
    return this.examsService.getExamByCourse(courseId);
  }

  @Post(':id/exam')
  @ApiOperation({ summary: 'Submit exam answers — triggers completion detection' })
  submitExam(
    @Param('id') courseId: string,
    @Body() body: { answers: Record<string, string> },
    @CurrentUser() user: User,
  ) {
    return this.examsService.submitExam(user.id, courseId, body.answers);
  }

  @Get(':id/exam/results')
  @ApiOperation({ summary: 'Get all exam attempts for the current student in a course' })
  getResults(@Param('id') courseId: string, @CurrentUser() user: User) {
    return this.examsService.getResults(user.id, courseId);
  }

  @Post(':id/exam/setup')
  @UseGuards(RolesGuard)
  @Roles(UserRole.INSTRUCTOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create course exam (instructor/admin only)' })
  createExam(@Param('id') courseId: string, @Body() body: any) {
    return this.examsService.createExam(courseId, body);
  }
}
