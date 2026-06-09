import { IsOptional, IsString } from 'class-validator';

export class AddBeneficiaryDto {
  @IsString()
  @IsOptional()
  partyType?: string;

  @IsString()
  name!: string;

  @IsString()
  iban!: string;

  @IsString()
  @IsOptional()
  bic?: string;

  @IsString()
  @IsOptional()
  bankName?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  purposeCode?: string;
}
