import { Controller, Get, Inject } from '@nestjs/common';
import { GuidesService } from '../../services/user/guides.service';
import { BillingService } from '../../services/user/billing.service';

@Controller('user')
export class GuidesController {
  constructor(
    @Inject(GuidesService) private readonly guidesService: GuidesService,
    @Inject(BillingService) private readonly billingService: BillingService,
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