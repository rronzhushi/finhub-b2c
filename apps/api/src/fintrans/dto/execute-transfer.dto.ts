import { IsNotEmpty, IsObject, IsString } from 'class-validator';

export class ExecuteTransferDto {
  @IsString()
  @IsNotEmpty()
  preparedOrderId!: string;

  @IsString()
  @IsNotEmpty()
  confirmationCode!: string;

  @IsObject()
  consentConfirmation!: { otp: string; approved: boolean };
}
