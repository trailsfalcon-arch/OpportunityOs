import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { WorkMode, EmploymentType } from '@prisma/client';

export class UpdateProfileDto {
  @IsOptional()
  @IsArray()
  @IsEnum(WorkMode, { each: true })
  preferredWorkModes?: WorkMode[];

  @IsOptional()
  @IsArray()
  @IsEnum(EmploymentType, { each: true })
  preferredEmploymentTypes?: EmploymentType[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferredLocations?: string[];
}
