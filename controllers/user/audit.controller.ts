import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ComplianceAuditService } from '../../services/user/compliance-audit.service';
import { RunAuditDto } from '../../user/dto/run-audit.dto';

@Controller('user')
export class AuditController {
  constructor(
    @Inject(ComplianceAuditService)
    private readonly auditService: ComplianceAuditService,
  ) {}

  @Get('audit/standards')
  listAuditStandards() {
    return this.auditService.listAuditStandards();
  }

  @Post('audit')
  @UseInterceptors(FileInterceptor('file'))
  runAudit(
    @Body(
      new ValidationPipe({
        expectedType: RunAuditDto,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    )
    dto: RunAuditDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.auditService.runAudit(dto, file);
  }

  @Get('reports')
  listReports(@Query('accountId', ParseIntPipe) accountId: number) {
    return this.auditService.listReports(accountId);
  }

  @Delete('reports/:id')
  deleteReport(
    @Param('id', ParseIntPipe) id: number,
    @Query('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.auditService.softDeleteReport(id, accountId);
  }
}
