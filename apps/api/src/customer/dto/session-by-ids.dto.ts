import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class SessionByIdsDto {
  @ApiProperty({ example: 'pass1234' })
  @IsString()
  password!: string;
}
