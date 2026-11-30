import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class RunAuditDto {
  @IsInt()
  @Min(1)
  accountId: number;

  @IsInt()
  @Min(1)
  standardId: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  dossierId?: number;

  @IsString()
  @IsOptional()
  textContent?: string;
}