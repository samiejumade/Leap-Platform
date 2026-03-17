import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { CertificatesService }    from './certificates.service';
import { CertificatesController } from './certificates.controller';
import { Certificate }            from './entities/certificate.entity';
import { PdfService }             from './pdf.service';
import { IssuanceProcessor }      from './issuance.processor';
import { BlockchainModule }       from '../blockchain/blockchain.module';
import { IpfsModule }             from '../ipfs/ipfs.module';
import { UsersModule }            from '../users/users.module';
import { CoursesModule }          from '../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Certificate]),
    BullModule.registerQueue({ name: 'issuance' }),
    BlockchainModule,
    IpfsModule,
    UsersModule,
    CoursesModule,
  ],
  controllers: [CertificatesController],
  providers:   [CertificatesService, PdfService, IssuanceProcessor],
  exports:     [CertificatesService],
})
export class CertificatesModule {}
