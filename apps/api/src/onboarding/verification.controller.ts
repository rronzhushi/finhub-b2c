import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BffResponseInterceptor } from '../common/interceptors/bff-response.interceptor';
import { ApprovalDecision, ApproveVerificationDto } from './dto/approve-verification.dto';
import { RejectVerificationDto } from './dto/reject-verification.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { OnboardingService } from './onboarding.service';

@ApiTags('verifications')
@Controller('verifications')
@UseGuards(JwtAuthGuard)
@UseInterceptors(BffResponseInterceptor)
@ApiBearerAuth()
export class VerificationController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Post(':verificationId/documents')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Upload document metadata — triggers PENDING_VERIFICATION on first upload' })
  uploadDocument(
    @Param('verificationId') verificationId: string,
    @Body() dto: UploadDocumentDto,
  ) {
    return this.onboardingService.uploadDocument(verificationId, dto);
  }

  @Post(':verificationId/approve')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve KYC — requires PENDING_VERIFICATION; admin only' })
  approveVerification(
    @Param('verificationId') verificationId: string,
    @Body() dto: ApproveVerificationDto,
  ) {
    return this.onboardingService.approveVerification(verificationId, dto);
  }

  @Post(':verificationId/reject')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject KYC — requires PENDING_VERIFICATION; admin only; reviewNote stored' })
  rejectVerification(
    @Param('verificationId') verificationId: string,
    @Body() dto: RejectVerificationDto,
  ) {
    return this.onboardingService.approveVerification(verificationId, {
      status: ApprovalDecision.REJECTED,
      userId: dto.userId,
      comment: dto.reviewNote,
    });
  }
}
