import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActorType, OtpPurpose } from '../../generated/prisma';
import { IsEnum, IsOptional, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class RequestOtpDto {
  @ApiProperty({ example: '7756873424' })
  @Matches(/^[6-9]\d{9}$/, { message: 'mobile must be a valid 10-digit Indian mobile number' })
  mobile!: string;

  @ApiProperty({ enum: ActorType, default: ActorType.CUSTOMER })
  @IsEnum(ActorType)
  actorType!: ActorType;

  @ApiProperty({ enum: OtpPurpose, default: OtpPurpose.LOGIN })
  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;
}

export class VerifyOtpDto extends RequestOtpDto {
  @ApiProperty({ example: '482193' })
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  otp!: string;

  @ApiPropertyOptional({ description: 'Required when creating a new customer registration.' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(40)
  refreshToken!: string;
}

export class LogoutDto extends RefreshTokenDto {}
