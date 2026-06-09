import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BffResponseInterceptor } from '../common/interceptors/bff-response.interceptor';
import { ApprovalDecision, ApproveVerificationDto } from './dto/approve-verification.dto';
import { RejectVerificationDto } from './dto/reject-verification.dto';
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
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload KYC document — saves file to uploads/, triggers PENDING_VERIFICATION on first upload' })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(process.cwd(), 'uploads'),
        filename: (_req, file, cb) =>
          cb(null, `${randomUUID()}-${file.originalname.replace(/\s+/g, '_')}`),
      }),
    }),
  )
  uploadDocument(
    @Param('verificationId') verificationId: string,
    @Body() body: Record<string, string>,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.onboardingService.uploadDocument(verificationId, {
      documentType: body?.documentType ?? '',
      file,
    });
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
