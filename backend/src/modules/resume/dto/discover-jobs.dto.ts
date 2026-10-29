import { IsOptional, IsString } from 'class-validator';

export class DiscoverJobsDto {
  @IsOptional()
  @IsString()
  query?: string;
}
