import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsDefined,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class QuoteAnswerDto {
  @ApiProperty()
  @IsString()
  @MaxLength(30)
  fieldId!: string;

  @ApiProperty({ description: 'JSON-compatible value matching the configured custom field.' })
  @IsDefined()
  value!: unknown;
}

export class CreateQuoteRequestDto {
  @ApiProperty()
  @IsString()
  serviceId!: string;

  @ApiProperty()
  @IsString()
  addressId!: string;

  @ApiProperty({ type: [QuoteAnswerDto] })
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => QuoteAnswerDto)
  answers!: QuoteAnswerDto[];
}

export class QuoteMessageDto {
  @ApiProperty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1)
  @MaxLength(4000)
  message!: string;

  @ApiPropertyOptional({ type: [String], description: 'Previously uploaded storage keys.' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(500, { each: true })
  attachments?: string[];
}

export class QuotationLineDto {
  @ApiProperty()
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(1)
  @MaxLength(255)
  description!: string;

  @ApiProperty({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;

  @ApiProperty({ description: 'Integer paise.' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  unitPricePaise!: number;

  @ApiProperty({ default: 1800, description: 'Tax rate in basis points; 1800 = 18%.' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  taxRateBps!: number;
}

export class CreateQuotationDto {
  @ApiProperty({ type: [QuotationLineDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => QuotationLineDto)
  items!: QuotationLineDto[];

  @ApiPropertyOptional({ description: 'Integer paise.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  discountPaise: number = 0;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  terms?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validUntil?: string;
}

export class AcceptQuotationDto {
  @ApiProperty()
  @IsDateString()
  scheduledStart!: string;
}

export class RequestQuotationRevisionDto {
  @ApiProperty({ description: 'The concrete scope or commercial changes the customer is requesting.' })
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(10)
  @MaxLength(4000)
  message!: string;
}

export class RejectQuotationDto {
  @ApiProperty({ description: 'The customer reason recorded with the final rejection decision.' })
  @IsString()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MinLength(10)
  @MaxLength(2000)
  reason!: string;
}
