import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { VerificationService } from './verification.service';
import { Public } from '../common/decorators';

@ApiTags('verification')
@Controller('certificates')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  /**
   * Public endpoint — no authentication required.
   * Verifies a certificate against Hyperledger Besu.
   */
  @Public()
  @Get('verify/:id')
  @ApiOperation({ summary: 'Publicly verify a certificate using blockchain (no auth required)' })
  verify(@Param('id') id: string) {
    return this.verificationService.verify(id);
  }
}
