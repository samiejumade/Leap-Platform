import { Controller, Post, Get, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ProgressService } from './progress.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators';
import { User } from '../users/entities/user.entity';

@ApiTags('progress')
@Controller('lessons')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Post(':id/complete')
  @ApiOperation({ summary: 'Mark a lesson as completed for the current student' })
  async completeLesson(
    @Param('id') lessonId: string,
    @Body() body: { timeSpentSeconds?: number },
    @CurrentUser() user: User,
  ) {
    try {
      return await this.progressService.completeLesson(user.id, lessonId, body.timeSpentSeconds);
    } catch (err) {
      console.error('[ProgressController] completeLesson error:', err.message, err.stack);
      return { error: err.message, stack: err.stack };
    }
  }

  @Get('progress/:courseId')
  @ApiOperation({ summary: 'Get lesson completion progress for a course' })
  getProgress(@Param('courseId') courseId: string, @CurrentUser() user: User) {
    return this.progressService.getProgress(user.id, courseId);
  }
}
