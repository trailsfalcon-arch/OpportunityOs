import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class GenerateCoverLetterDto {
  @IsString()
  @IsNotEmpty()
  resumeText: string;

  @IsString()
  @IsNotEmpty()
  jobDescription: string;

  @IsString()
  @IsOptional()
  jobTitle?: string;

  @IsString()
  @IsOptional()
  company?: string;
}
