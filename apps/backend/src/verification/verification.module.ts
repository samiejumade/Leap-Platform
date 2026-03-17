import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { VerificationService }    from './verification.service';
import { VerificationController } from './verification.controller';
import { BlockchainModule }       from '../blockchain/blockchain.module';
import { IpfsModule }             from '../ipfs/ipfs.module';
import { Certificate }            from '../certificates/entities/certificate.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Certificate]), BlockchainModule, IpfsModule],
  controllers: [VerificationController],
  providers:   [VerificationService],
  exports:     [VerificationService],
})
export class VerificationModule {}
