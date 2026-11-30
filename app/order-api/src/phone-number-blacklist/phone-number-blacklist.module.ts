import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemConfigModule } from 'src/system-config/system-config.module';
import { PhoneNumberBlacklistController } from './phone-number-blacklist.controller';
import { PhoneNumberBlacklist } from './phone-number-blacklist.entity';
import { PhoneNumberBlacklistService } from './phone-number-blacklist.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PhoneNumberBlacklist]),
    ConfigModule,
    SystemConfigModule,
  ],
  controllers: [PhoneNumberBlacklistController],
  providers: [PhoneNumberBlacklistService],
  exports: [PhoneNumberBlacklistService],
})
export class PhoneNumberBlacklistModule {}
