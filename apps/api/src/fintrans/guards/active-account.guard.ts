import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { LifecycleStatus, WalletStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ActiveAccountGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const accountId: string = request.params.accountId;

    const wallet = await this.prisma.wallet.findUnique({
      where: { accountId },
      include: { customer: true },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    if (wallet.status !== WalletStatus.ACTIVE) {
      throw new UnprocessableEntityException('Wallet is not active');
    }

    if (wallet.customer.lifecycleStatus !== LifecycleStatus.ACTIVE) {
      throw new UnprocessableEntityException('Customer is not active');
    }

    request['wallet'] = wallet;
    return true;
  }
}
