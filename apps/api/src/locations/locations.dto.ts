import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class PincodeQueryDto {
  @ApiProperty({ example: '570001' })
  @Matches(/^\d{6}$/)
  pincode!: string;
}

export class CityQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  stateCode?: string;
}

export class CreateAddressDto {
  @ApiProperty({ example: 'Home' })
  @IsString()
  @MinLength(2)
  @MaxLength(40)
  label!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  recipientName!: string;

  @ApiProperty()
  @Matches(/^[6-9]\d{9}$/)
  mobile!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(191)
  houseBuilding!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  street?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(191)
  landmark?: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  locality!: string;

  @ApiProperty({ example: 'Mysuru' })
  @IsString()
  @MaxLength(100)
  city!: string;

  @ApiProperty({ example: 'Karnataka' })
  @IsString()
  @MaxLength(100)
  state!: string;

  @ApiProperty({ example: '570001' })
  @Matches(/^\d{6}$/)
  pincode!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  longitude?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateAddressDto extends PartialType(CreateAddressDto) {}

export class ReverseGeocodeQueryDto {
  @ApiProperty({ example: 12.2958 })
  @Type(() => Number)
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 76.6394 })
  @Type(() => Number)
  @IsLongitude()
  longitude!: number;
}

export class AutocompleteQueryDto {
  @ApiProperty({ example: 'Vijayanagar Mysuru' })
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  input!: string;

  @ApiPropertyOptional({ description: 'A fresh UUID-style token shared with place resolve for billing/session grouping.' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{16,100}$/)
  sessionToken?: string;
}

export class ResolvePlaceQueryDto {
  @ApiPropertyOptional({ description: 'The same autocomplete session token, when one was used.' })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{16,100}$/)
  sessionToken?: string;
}

export class PlaceParamsDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{10,250}$/)
  placeId!: string;
}
