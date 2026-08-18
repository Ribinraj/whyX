import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ActorType,
  MediaClaimType,
  MediaPurpose,
  MediaType,
  SystemRole,
} from '../../generated/prisma';

function optionalBoolean(value: unknown): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}

export enum MediaClaimState {
  CLAIMED = 'CLAIMED',
  UNCLAIMED = 'UNCLAIMED',
  INCOMPLETE = 'INCOMPLETE',
}

export class AdminSystemListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize: number = 20;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortDirection: 'asc' | 'desc' = 'asc';
}

export class RoleListQueryDto extends AdminSystemListQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => optionalBoolean(value))
  @IsBoolean()
  active?: boolean;
}

export class PermissionListQueryDto extends AdminSystemListQueryDto {}

export class SystemUserListQueryDto extends AdminSystemListQueryDto {
  @ApiPropertyOptional({ enum: SystemRole })
  @IsOptional()
  @IsEnum(SystemRole)
  role?: SystemRole;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => optionalBoolean(value))
  @IsBoolean()
  active?: boolean;
}

export class MediaInventoryQueryDto extends AdminSystemListQueryDto {
  @ApiPropertyOptional({ enum: MediaPurpose })
  @IsOptional()
  @IsEnum(MediaPurpose)
  purpose?: MediaPurpose;

  @ApiPropertyOptional({ enum: MediaType })
  @IsOptional()
  @IsEnum(MediaType)
  mediaType?: MediaType;

  @ApiPropertyOptional({ enum: ActorType })
  @IsOptional()
  @IsEnum(ActorType)
  uploaderType?: ActorType;

  @ApiPropertyOptional({ enum: MediaClaimType })
  @IsOptional()
  @IsEnum(MediaClaimType)
  claimedByType?: MediaClaimType;

  @ApiPropertyOptional({ enum: MediaClaimState })
  @IsOptional()
  @IsEnum(MediaClaimState)
  claimState?: MediaClaimState;

  @ApiPropertyOptional({ enum: ['createdAt', 'sizeBytes'], default: 'createdAt' })
  @IsOptional()
  @IsIn(['createdAt', 'sizeBytes'])
  sortBy: 'createdAt' | 'sizeBytes' = 'createdAt';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  override sortDirection: 'asc' | 'desc' = 'desc';
}

export class UpdateRoleDto {
  @ApiPropertyOptional({ nullable: true, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class ReplaceRolePermissionsDto {
  @ApiProperty({ type: [String], description: 'Complete desired permission-id set.' })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  permissionIds!: string[];
}

export class ReplaceSystemUserRolesDto {
  @ApiPropertyOptional({ type: [String], description: 'Preferred role-id contract.' })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(30, { each: true })
  roleIds?: string[];

  @ApiPropertyOptional({ enum: SystemRole, isArray: true, description: 'Compatibility contract using role names.' })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsEnum(SystemRole, { each: true })
  roles?: SystemRole[];
}
