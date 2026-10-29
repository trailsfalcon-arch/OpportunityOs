import { IsString, MinLength } from 'class-validator';

export class AtsScoreDto {
  @IsString()
  @MinLength(30, { message: 'resumeText looks too short — paste your full resume text.' })
  resumeText!: string;

  @IsString()
  @MinLength(30, { message: 'jobDescription looks too short — paste the full job posting.' })
  jobDescription!: string;
}
