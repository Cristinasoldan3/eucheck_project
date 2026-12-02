import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Multer } from 'multer';
import { ComplianceAuditService } from '../../services/user/compliance-audit.service';
import { RunAuditDto } from '../../user/dto/run-audit.dto';

@Controller('api/user')
export class AuditController {
  constructor(private readonly auditService: ComplianceAuditService) {}

  @Post('audit')
  @UseInterceptors(FileInterceptor('file'))
  runAudit(
    @Body() dto: RunAuditDto,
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