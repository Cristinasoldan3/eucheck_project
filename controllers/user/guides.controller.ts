import { Controller, Get } from '@nestjs/common';
import { GuidesService } from '../../services/user/guides.service';
import { BillingService } from '../../services/user/billing.service';

@Controller('api/user')
export class GuidesController {
  constructor(
    private readonly guidesService: GuidesService,
    private readonly billingService: BillingService,
  ) {}

  @Get('guides')
  getGuides() {
    return this.guidesService.getGuidesOverview();
  }

  @Get('plans')
  getPlans() {
    return this.billingService.getPlans();
  }
}