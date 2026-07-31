import {
  Controller, Get, Post, Put, Delete,
  Param, Body, UseGuards, Query
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ModulesService } from './modules.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Public, Roles } from '../common/decorators';
import { User, UserRole } from '../users/entities/user.entity';

@ApiTags('modules')
@Controller()
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class ModulesController {
  constructor(private readonly modulesService: ModulesService) {}

  // ─── Public / Student Endpoints ──────────────────────────────────────────

  /** Get all modules for a course with progress (for enrolled student) */
  @Get('courses/:courseId/modules')
  @ApiOperation({ summary: 'Get course modules with progress' })
  getModules(@Param('courseId') courseId: string, @CurrentUser() user: User) {
    return this.modulesService.getModulesByCourse(courseId, user?.id);
  }

  /** Get a single chapter with full content (including quiz questions) */
  @Get('chapters/:chapterId')
  @ApiOperation({ summary: 'Get chapter content' })
  async getChapter(@Param('chapterId') chapterId: string, @CurrentUser() user: User) {
    // TODO: find enrollment for user to pass enrollmentId
    return this.modulesService.getChapter(chapterId);
  }

  /** Mark a chapter as complete (video/article/ppt) */
  @Post('chapters/:chapterId/complete')
  @ApiOperation({ summary: 'Mark a chapter as complete' })
  completeChapter(
    @Param('chapterId') chapterId: string,
    @Body() body: { timeSpentSecs?: number },
    @CurrentUser() user: User,
  ) {
    return this.modulesService.completeChapter(user.id, chapterId, body.timeSpentSecs);
  }

  /** Submit quiz answers for a quiz chapter */
  @Post('chapters/:chapterId/quiz')
  @ApiOperation({ summary: 'Submit quiz answers' })
  submitQuiz(
    @Param('chapterId') chapterId: string,
    @Body() body: { answers: string[] },
    @CurrentUser() user: User,
  ) {
    return this.modulesService.submitQuiz(user.id, chapterId, body.answers);
  }

  // ─── Admin Endpoints ─────────────────────────────────────────────────────

  /** Get analytics per module for admin */
  @Get('admin/courses/:courseId/analytics')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Course analytics by module (admin)' })
  getCourseAnalytics(@Param('courseId') courseId: string) {
    return this.modulesService.getCourseAnalytics(courseId);
  }

  /** Create module */
  @Post('admin/courses/:courseId/modules')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  createModule(@Param('courseId') courseId: string, @Body() dto: any) {
    return this.modulesService.createModule(courseId, dto);
  }

  /** Update module */
  @Put('admin/modules/:moduleId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  updateModule(@Param('moduleId') moduleId: string, @Body() dto: any) {
    return this.modulesService.updateModule(moduleId, dto);
  }

  /** Delete module */
  @Delete('admin/modules/:moduleId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  deleteModule(@Param('moduleId') moduleId: string) {
    return this.modulesService.deleteModule(moduleId);
  }

  /** Create chapter */
  @Post('admin/modules/:moduleId/chapters')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  createChapter(@Param('moduleId') moduleId: string, @Body() dto: any) {
    return this.modulesService.createChapter(moduleId, dto);
  }

  /** Update chapter */
  @Put('admin/chapters/:chapterId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  updateChapter(@Param('chapterId') chapterId: string, @Body() dto: any) {
    return this.modulesService.updateChapter(chapterId, dto);
  }

  /** Delete chapter */
  @Delete('admin/chapters/:chapterId')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  deleteChapter(@Param('chapterId') chapterId: string) {
    return this.modulesService.deleteChapter(chapterId);
  }
}
