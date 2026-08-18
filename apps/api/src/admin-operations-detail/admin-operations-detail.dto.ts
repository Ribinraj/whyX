import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateAdminServiceNoteDto {
  @ApiProperty({ description: 'Internal operations note. Never exposed to the customer.' })
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  note!: string;
}

export class CancelAdminBookingDto {
  @ApiProperty({ description: 'Specific audited reason for cancelling the booking.' })
  @Transform(trim)
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  reason!: string;
}
