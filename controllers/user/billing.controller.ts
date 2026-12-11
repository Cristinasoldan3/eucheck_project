import {
  Body,
  Controller,
  Get,
  Inject,
  ParseIntPipe,
  Post,
  Query,
  ValidationPipe,
} from '@nestjs/common';
import { BillingService } from '../../services/user/billing.service';
import { RequestB2bOrderDto } from '../../user/dto/request-b2b-order.dto';

@Controller('api/user')
export class BillingController {
  constructor(
    @Inject(BillingService) private readonly billingService: BillingService,
  ) {}

  @Get('account')
  getAccount(@Query('accountId', ParseIntPipe) accountId: number) {
    return this.billingService.getAccountOverview(accountId);
  }

  @Post('orders/b2b')
  requestB2bOrder(
    @Body(new ValidationPipe({ expectedType: RequestB2bOrderDto }))
    dto: RequestB2bOrderDto,
  ) {
    return this.billingService.requestB2bOrder(dto);
  }
}