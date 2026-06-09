import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';

export enum ApprovalDecision {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class ApproveVerificationDto {
  @ApiProperty({ enum: ApprovalDecision, example: ApprovalDecision.APPROVED })
  @IsEnum(ApprovalDecision)
  status!: ApprovalDecision;

  @ApiProperty({ example: '00000000-0000-4000-8000-000000000001' })
  @IsUUID()
  userId!: string;

  @ApiProperty({ required: false, example: 'KYC validated' })
  @IsString()
  @IsOptional()
  comment?: string;

  @ApiProperty({ required: false, example: 'KYC' })
  @IsString()
  @IsOptional()
  verificationType?: string;
}
