import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BffResponseInterceptor } from '../common/interceptors/bff-response.interceptor';
import { AcceptConsentDto } from './dto/accept-consent.dto';
import { OnboardingService } from './onboarding.service';

@ApiTags('onboarding')
@Controller()
@UseInterceptors(BffResponseInterceptor)
@ApiBearerAuth()
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get('customer/individual/categorization/hierarchy/:tenantId')
  @ApiOperation({ summary: 'Get categorization hierarchy (static)' })
  getCategorization(@Param('tenantId') tenantId: string) {
    return this.onboardingService.getCategorization(tenantId);
  }

  @Post('customer/individual/:customerId/verification')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Initiate KYC verification — requires REGISTERED' })
  initVerification(@Param('customerId') customerId: string) {
    return this.onboardingService.initVerification(customerId);
  }

  @Post('customer/individual/:customerId/consents/:consentType')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Accept a consent — requires KYC_APPROVED' })
  acceptConsent(
    @Param('customerId') customerId: string,
    @Param('consentType') consentType: string,
    @Body() dto: AcceptConsentDto,
  ) {
    return this.onboardingService.acceptConsent(customerId, consentType, dto);
  }

  @Post('customer/individual/:customerId/activation')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate customer — requires KYC_APPROVED + all consents' })
  activateCustomer(@Param('customerId') customerId: string) {
    return this.onboardingService.activateCustomer(customerId);
  }
}
