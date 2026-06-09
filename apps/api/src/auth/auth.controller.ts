import { Body, Controller, HttpCode, Post, UseInterceptors } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BffResponseInterceptor } from '../common/interceptors/bff-response.interceptor';
import { AuthService } from './auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';

@ApiTags('auth')
@Controller('api/auth')
@UseInterceptors(BffResponseInterceptor)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Admin login — returns accessToken JWT' })
  login(@Body() dto: AdminLoginDto) {
    return this.authService.validateAdmin(dto.email, dto.password, dto.tenantId);
  }
}
