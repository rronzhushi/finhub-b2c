import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class RejectVerificationDto {
  @ApiProperty({ example: 'Document expired or unreadable' })
  @IsString()
  @IsNotEmpty()
  reviewNote!: string;

  @ApiProperty({ example: '00000000-0000-4000-8000-000000000001' })
  @IsUUID()
  userId!: string;
}
