import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class RequestB2bOrderDto {
  @IsInt()
  @Min(1)
  accountId: number;

  @IsString()
  @IsNotEmpty()
  tier: string;

  @IsString()
  @IsNotEmpty()
  invoiceName: string;

  @IsString()
  @IsNotEmpty()
  invoiceVatNumber: string;

  @IsString()
  @IsOptional()
  billingAddress?: string;

  @IsString()
  @IsOptional()
  country?: string;
}