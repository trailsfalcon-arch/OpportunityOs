import { IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const PROVIDERS = ['greenhouse', 'lever', 'ashby', 'remotive', 'adzuna'];

export class CreateJobSourceDto {
  @IsIn(PROVIDERS, { message: `provider must be one of: ${PROVIDERS.join(', ')}` })
  provider!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  label!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  token?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  secret?: string;

  @IsOptional()
  @IsObject()
  config?: Record<string, string>;
}
