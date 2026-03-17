import { Controller, Post, Get, Delete, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { EnrollmentsService } from './enrollments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators';
import { User } from '../users/entities/user.entity';

@ApiTags('enrollments')
@Controller('courses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post(':id/enroll')
  @ApiOperation({ summary: 'Enroll current student in a course' })
  enroll(@Param('id') courseId: string, @CurrentUser() user: User) {
    return this.enrollmentsService.enroll(user.id, courseId);
  }

  @Get('my-enrollments')
  @ApiOperation({ summary: 'Get all enrollments for the current student' })
  getMyEnrollments(@CurrentUser() user: User) {
    return this.enrollmentsService.getMyEnrollments(user.id);
  }

  @Delete(':id/enroll')
  @ApiOperation({ summary: 'Cancel enrollment in a course' })
  cancel(@Param('id') courseId: string, @CurrentUser() user: User) {
    return this.enrollmentsService.cancel(user.id, courseId);
  }
}
