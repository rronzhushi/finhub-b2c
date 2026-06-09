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
import { CustomerService } from './customer.service';
import { CustomerLoginDto } from './dto/customer-login.dto';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { SessionByIdsDto } from './dto/session-by-ids.dto';

@ApiTags('customer')
@Controller('customer/individual')
@UseInterceptors(BffResponseInterceptor)
export class CustomerController {
  constructor(private readonly customerService: CustomerService) {}

  @Post('registration')
  @ApiOperation({ summary: 'Register a new individual customer' })
  register(@Body() dto: RegisterCustomerDto) {
    return this.customerService.register(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Customer login (thin resolver) — resolves customerId/userId server-side',
  })
  loginByEmail(@Body() dto: CustomerLoginDto) {
    return this.customerService.createSessionByEmail(dto);
  }

  @Post(':customerId/users/:userId/sessions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Customer session — documented spec path' })
  createSession(
    @Param('customerId') customerId: string,
    @Param('userId') userId: string,
    @Body() dto: SessionByIdsDto,
  ) {
    return this.customerService.createSessionByIds(customerId, userId, dto.password);
  }

  @Get(':customerId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Customer profile — lifecycle + consents + verification' })
  getProfile(@Param('customerId') customerId: string) {
    return this.customerService.getProfile(customerId);
  }
}
