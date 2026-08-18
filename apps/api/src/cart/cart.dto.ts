import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsString, Matches, Max, Min, ValidateNested } from 'class-validator';

export class CartAddonInputDto {
  @ApiProperty()
  @IsString()
  addonId!: string;

  @ApiProperty({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;
}

export class AddCartItemDto {
  @ApiProperty()
  @IsString()
  serviceId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  variantId?: string;

  @ApiProperty({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;

  @ApiProperty({ example: '570001' })
  @Matches(/^\d{6}$/)
  pincode!: string;

  @ApiPropertyOptional({ type: [CartAddonInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CartAddonInputDto)
  addOns: CartAddonInputDto[] = [];
}

export class UpdateCartItemDto {
  @ApiProperty({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;

  @ApiPropertyOptional({ type: [CartAddonInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CartAddonInputDto)
  addOns?: CartAddonInputDto[];
}

export class ReplaceCartItemDto {
  @ApiProperty()
  @IsString()
  serviceId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  variantId?: string;

  @ApiProperty({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;

  @ApiPropertyOptional({ type: [CartAddonInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CartAddonInputDto)
  addOns: CartAddonInputDto[] = [];
}

export class ReplaceCartDto {
  @ApiProperty({ example: '570001' })
  @Matches(/^\d{6}$/)
  pincode!: string;

  @ApiProperty({ type: [ReplaceCartItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ReplaceCartItemDto)
  items!: ReplaceCartItemDto[];
}
