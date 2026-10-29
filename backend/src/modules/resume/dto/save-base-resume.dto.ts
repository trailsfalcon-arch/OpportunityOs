import { IsString, MaxLength, MinLength } from 'class-validator';

export class SaveBaseResumeDto {
  @IsString()
  @MinLength(30, { message: 'Paste your full resume text (at least a few lines).' })
  @MaxLength(30000)
  rawText!: string;
}
