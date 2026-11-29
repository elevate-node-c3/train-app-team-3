import { IsOptional, IsString } from 'class-validator';

export class UpdateCoachClassDto {
  @IsOptional()
  @IsString()
  name_ar?: string;

  @IsOptional()
  @IsString()
  name_en?: string;
}