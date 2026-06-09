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
import { AddBeneficiaryDto } from './dto/add-beneficiary.dto';
import { ExecuteTransferDto } from './dto/execute-transfer.dto';
import { PrepareTransferDto } from './dto/prepare-transfer.dto';
import { FintransService } from './fintrans.service';
import { ActiveAccountGuard } from './guards/active-account.guard';

@ApiTags('fintrans')
@Controller('fintrans')
@UseGuards(JwtAuthGuard, ActiveAccountGuard)
@UseInterceptors(BffResponseInterceptor)
@ApiBearerAuth()
export class FintransController {
  constructor(private readonly fintransService: FintransService) {}

  @Get(':accountId/balance')
  @ApiOperation({ summary: 'Get account balance — requires ACTIVE customer + wallet' })
  getBalance(@Param('accountId') accountId: string) {
    return this.fintransService.getBalance(accountId);
  }

  @Get(':accountId/beneficiaries')
  @ApiOperation({ summary: 'List beneficiaries for account' })
  getBeneficiaries(@Param('accountId') accountId: string) {
    return this.fintransService.getBeneficiaries(accountId);
  }

  @Post(':accountId/beneficiaries')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a beneficiary' })
  addBeneficiary(
    @Param('accountId') accountId: string,
    @Body() dto: AddBeneficiaryDto,
  ) {
    return this.fintransService.addBeneficiary(accountId, dto);
  }

  @Post(':accountId/types/:operationType/prepare')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Prepare a transfer — reserves funds, returns preparedOrderId' })
  prepare(
    @Param('accountId') accountId: string,
    @Body() dto: PrepareTransferDto,
  ) {
    return this.fintransService.prepare(accountId, dto);
  }

  @Post(':accountId/types/:operationType/execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute a prepared transfer — OTP 123456' })
  execute(
    @Param('accountId') accountId: string,
    @Body() dto: ExecuteTransferDto,
  ) {
    return this.fintransService.execute(accountId, dto);
  }

  @Get(':accountId/orders')
  @ApiOperation({ summary: 'List all orders/transactions for account' })
  getOrders(@Param('accountId') accountId: string) {
    return this.fintransService.getOrders(accountId);
  }

  @Get(':accountId/orders/:orderId')
  @ApiOperation({ summary: 'Get a single order by ID' })
  getOrder(
    @Param('accountId') accountId: string,
    @Param('orderId') orderId: string,
  ) {
    return this.fintransService.getOrder(accountId, orderId);
  }
}
