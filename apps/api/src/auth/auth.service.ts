import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateAdmin(
    email: string,
    password: string,
    tenantId: string,
  ): Promise<{ accessToken: string }> {
    const admin = await this.prisma.admin.findUnique({ where: { email } });
    if (!admin) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    if (admin.tenantId && admin.tenantId !== tenantId) {
      throw new UnauthorizedException('Invalid tenantId');
    }

    const payload: JwtPayload = {
      sub: admin.id,
      email: admin.email,
      role: 'ADMIN',
    };
    return { accessToken: this.signToken(payload) };
  }

  signToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload);
  }
}
