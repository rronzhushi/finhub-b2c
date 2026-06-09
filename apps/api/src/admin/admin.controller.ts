import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminLoginDto } from '../auth/dto/admin-login.dto';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BffResponseInterceptor } from '../common/interceptors/bff-response.interceptor';
import { AdminService } from './admin.service';

@ApiTags('admin')
@Controller('admin')
@UseInterceptors(BffResponseInterceptor)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('sessions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin login — returns accessToken' })
  login(@Body() dto: AdminLoginDto) {
    return this.adminService.loginAdmin(dto);
  }

  @Get('customers')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List customers, optionally filtered by lifecycle stage' })
  @ApiQuery({ name: 'stage', required: false, description: 'e.g. PENDING_VERIFICATION, KYC_APPROVED, ACTIVE' })
  getCustomers(@Query('stage') stage?: string) {
    return this.adminService.getCustomers(stage);
  }

  @Get('verifications')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List verifications, optionally filtered by status' })
  @ApiQuery({ name: 'status', required: false, description: 'e.g. PENDING, APPROVED, REJECTED' })
  getVerifications(@Query('status') status?: string) {
    return this.adminService.getVerifications(status);
  }

  @Get('wallets')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cross-customer wallet overview' })
  getAllWallets() {
    return this.adminService.getAllWallets();
  }

  @Get('transactions')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cross-customer transaction history (last 100)' })
  getAllTransactions() {
    return this.adminService.getAllTransactions();
  }
}
