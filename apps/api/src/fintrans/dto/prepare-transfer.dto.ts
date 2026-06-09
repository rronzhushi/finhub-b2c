import { IsObject, IsOptional, IsString } from 'class-validator';

export class PrepareTransferDto {
  @IsObject()
  sourceAccount!: { accountId: string };

  @IsObject()
  target!: { beneficiaryId: string };

  @IsObject()
  amount!: { value: string; currency: string; scale: number };

  @IsString()
  @IsOptional()
  type?: string;

  @IsString()
  @IsOptional()
  reference?: string;

  @IsString()
  @IsOptional()
  description?: string;
}
