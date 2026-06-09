import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UploadDocumentDto {
  @ApiProperty({ example: 'PASSPORT' })
  @IsString()
  documentType!: string;

  @ApiProperty({ example: 'passport.pdf' })
  @IsString()
  fileName!: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  mimeType!: string;

  // Accepted in the request but not stored — no real file storage
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  fileContent?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;
}
