import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { AuthService } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { CustomerLoginDto } from './dto/customer-login.dto';
import { RegisterCustomerDto } from './dto/register-customer.dto';

@Injectable()
export class CustomerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async register(dto: RegisterCustomerDto) {
    const existing = await this.prisma.customer.findUnique({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const customerId = randomUUID();
    const userId = randomUUID();

    const customer = await this.prisma.customer.create({
      data: {
        customerId,
        userId,
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: new Date(dto.dateOfBirth),
        nationality: dto.nationality,
        categoryId: dto.categoryId,
        gender: dto.gender,
        phone: dto.phone,
        placeOfBirth: dto.placeOfBirth,
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _pw, ...safe } = customer;
    return safe;
  }

  async createSessionByEmail(dto: CustomerLoginDto): Promise<{ token: string }> {
    const customer = await this.prisma.customer.findUnique({
      where: { email: dto.email },
    });
    if (!customer) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, customer.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const token = this.authService.signToken({
      sub: customer.customerId,
      email: customer.email,
      role: 'CUSTOMER',
      customerId: customer.customerId,
      userId: customer.userId,
    });
    return { token };
  }

  async getProfile(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { customerId },
      include: {
        consents: { orderBy: { acceptedAt: 'asc' } },
        verifications: {
          orderBy: { submittedAt: 'desc' },
          take: 1,
          include: { documents: true },
        },
      },
    });
    if (!customer) throw new NotFoundException(`Customer ${customerId} not found`);
    const { passwordHash: _pw, ...safe } = customer;
    return { ...safe, verification: safe.verifications[0] ?? null };
  }

  async createSessionByIds(
    customerId: string,
    userId: string,
    password: string,
  ): Promise<{ token: string }> {
    const customer = await this.prisma.customer.findUnique({
      where: { customerId },
    });
    if (!customer || customer.userId !== userId) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, customer.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const token = this.authService.signToken({
      sub: customer.customerId,
      email: customer.email,
      role: 'CUSTOMER',
      customerId: customer.customerId,
      userId: customer.userId,
    });
    return { token };
  }
}
