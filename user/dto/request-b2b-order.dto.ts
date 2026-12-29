import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class RequestB2bOrderDto {
  @IsInt()
  @Min(1)
  accountId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  tier: string;

  @IsBoolean()
  isCompany: boolean;

  @IsUUID('4')
  requestId: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  invoiceName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  invoiceVatNumber?: string;

  @IsString()
  @IsOptional()
  @MaxLength(500)
  billingAddress?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  country?: string;
}
