import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { FintransController } from './fintrans.controller';
import { FintransService } from './fintrans.service';
import { ActiveAccountGuard } from './guards/active-account.guard';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [FintransController],
  providers: [FintransService, ActiveAccountGuard],
})
export class FintransModule {}
