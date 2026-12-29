import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

function parseFormInteger({ value }: { value: unknown }) {
  return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
}

export class RunAuditDto {
  @Transform(parseFormInteger)
  @IsInt()
  @Min(1)
  accountId: number;

  @Transform(parseFormInteger)
  @IsInt()
  @Min(1)
  standardId: number;

  @Transform(parseFormInteger)
  @IsInt()
  @Min(1)
  @IsOptional()
  dossierId?: number;

  @IsString()
  @IsOptional()
  textContent?: string;
}
