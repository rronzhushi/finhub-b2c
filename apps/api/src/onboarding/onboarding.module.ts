import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { LifecycleModule } from '../lifecycle/lifecycle.module';
import { PrismaModule } from '../prisma/prisma.module';
import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';
import { VerificationController } from './verification.controller';

@Module({
  imports: [PrismaModule, AuthModule, LifecycleModule],
  controllers: [OnboardingController, VerificationController],
  providers: [OnboardingService],
})
export class OnboardingModule {}
