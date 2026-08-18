import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '../../generated/prisma';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CheckoutDto {
  @ApiProperty()
  @IsString()
  addressId!: string;

  @ApiProperty({ example: '2026-08-15T04:30:00.000Z', description: 'ISO-8601 instant; displayed in Asia/Kolkata.' })
  @IsDateString()
  scheduledStart!: string;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.ONLINE_GATEWAY })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod = PaymentMethod.ONLINE_GATEWAY;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  customerInstructions?: string;
}
