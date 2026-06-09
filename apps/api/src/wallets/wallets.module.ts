import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { WalletsController } from './wallets.controller';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [WalletsController],
})
export class WalletsModule {}
