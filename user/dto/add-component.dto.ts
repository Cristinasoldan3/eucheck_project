import { IsBoolean, IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

export class AddComponentDto {
  @IsInt()
  @Min(1)
  accountId: number;

  @IsString()
  @IsNotEmpty()
  componentName: string;

  @IsBoolean()
  hasCeMark: boolean;

  @IsBoolean()
  isRohsCompliant: boolean;
}