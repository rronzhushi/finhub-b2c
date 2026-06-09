export interface JwtPayload {
  sub: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
  customerId?: string;
  userId?: string;
}
