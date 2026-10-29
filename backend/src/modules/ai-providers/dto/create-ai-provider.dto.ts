import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PRESET_IDS } from '../ai-provider.presets';

export class CreateAiProviderDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  label!: string;

  @IsIn(PRESET_IDS, { message: `provider must be one of: ${PRESET_IDS.join(', ')}` })
  provider!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  baseUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  apiKey?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  model!: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
