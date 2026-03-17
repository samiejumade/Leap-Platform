import { Controller, Post, Get, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CertificatesService } from './certificates.service';
import { BlockchainService } from '../blockchain/blockchain.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CurrentUser, Roles } from '../common/decorators';
import { User, UserRole } from '../users/entities/user.entity';

@ApiTags('certificates')
@Controller('certificates')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('JWT')
export class CertificatesController {
  constructor(
    private readonly certService: CertificatesService,
    private readonly blockchainService: BlockchainService,
  ) {}

  /** Blockchain health check - is the Besu node reachable? (admin) */
  @Get('admin/blockchain-status')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Check blockchain connectivity status' })
  async blockchainStatus() {
    try {
      const address = this.blockchainService.signerAddress;
      return {
        connected: address !== 'Not connected',
        signerAddress: address,
        node: process.env.BESU_RPC_URL || 'http://localhost:8545',
      };
    } catch (err) {
      return { connected: false, error: err.message };
    }
  }

  /** Get all certificates (admin view with student/course details) */
  @Get('admin/all')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all certificates (admin)' })
  getAllCertificates() {
    return this.certService.findAll();
  }

  /** Manual issuance trigger (admin only) */
  @Post('issue')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Manually issue a certificate (admin only)' })
  issue(@Body() body: { studentId: string; courseId: string; enrollmentId: string }) {
    return this.certService.manualIssue(body.studentId, body.courseId, body.enrollmentId);
  }

  /** Re-issue a failed certificate — re-attempt blockchain submission */
  @Post(':id/reissue')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Re-issue a failed certificate (admin only)' })
  reissue(@Param('id') id: string) {
    return this.certService.reissueFailed(id);
  }

  /** Get all certificates for the authenticated student */
  @Get('my')
  @ApiOperation({ summary: 'Get all my issued certificates' })
  getMyCertificates(@CurrentUser() user: User) {
    return this.certService.findByStudent(user.id);
  }

  /** Get a specific certificate by ID (UUID or CERT-xxx) */
  @Get(':id')
  @ApiOperation({ summary: 'Get certificate details by ID' })
  findOne(@Param('id') id: string) {
    return this.certService.findById(id);
  }

  /** Revoke a certificate (admin only) */
  @Post(':id/revoke')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Revoke a certificate (admin only)' })
  revoke(@Param('id') id: string, @Body() body: { reason: string }) {
    return this.certService.revoke(id, body.reason);
  }
}
