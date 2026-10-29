import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class TailorResumeDto {
  @IsString()
  @MinLength(30, { message: 'resumeText looks too short — paste your full resume text.' })
  resumeText!: string;

  @IsString()
  @MinLength(30, { message: 'jobDescription looks too short — paste the full job posting.' })
  jobDescription!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  jobTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  company?: string;

  @IsOptional()
  @IsBoolean()
  save?: boolean;
}
