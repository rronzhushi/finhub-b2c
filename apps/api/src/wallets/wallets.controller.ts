import {
  Controller,
  Get,
  NotFoundException,
  Param,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BffResponseInterceptor } from '../common/interceptors/bff-response.interceptor';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('wallets')
@Controller('wallets')
@UseGuards(JwtAuthGuard)
@UseInterceptors(BffResponseInterceptor)
@ApiBearerAuth()
export class WalletsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('customer/:customerId')
  @ApiOperation({ summary: 'Get wallet for a customer' })
  async getWallet(@Param('customerId') customerId: string) {
    const wallet = await this.prisma.wallet.findFirst({
      where: { customerId },
      include: { beneficiaries: true },
    });
    if (!wallet) throw new NotFoundException('No wallet found for this customer');
    return {
      ...wallet,
      balance: {
        value: String(wallet.balanceMinor),
        currency: wallet.currency,
        scale: wallet.scale,
      },
    };
  }
}
