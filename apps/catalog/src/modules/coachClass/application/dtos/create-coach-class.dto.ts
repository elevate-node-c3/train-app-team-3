import { IsString } from 'class-validator';

export class CreateCoachClassDto {
  @IsString()
  name_ar!: string;

  @IsString()
  name_en!: string;
}