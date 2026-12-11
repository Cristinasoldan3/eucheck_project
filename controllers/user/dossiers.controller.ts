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
  ValidationPipe,
} from '@nestjs/common';
import { DossiersService } from '../../services/user/dossiers.service';
import { CreateDossierDto } from '../../user/dto/create-dossier.dto';
import { AddComponentDto } from '../../user/dto/add-component.dto';

@Controller('api/user/dossiers')
export class DossiersController {
  constructor(
    @Inject(DossiersService) private readonly dossiersService: DossiersService,
  ) {}

  @Get()
  list(@Query('accountId', ParseIntPipe) accountId: number) {
    return this.dossiersService.listDossiers(accountId);
  }

  @Post()
  create(
    @Body(new ValidationPipe({ expectedType: CreateDossierDto }))
    dto: CreateDossierDto,
  ) {
    return this.dossiersService.createDossier(dto);
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Query('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.dossiersService.softDeleteDossier(id, accountId);
  }

  @Post(':id/components')
  addComponent(
    @Param('id', ParseIntPipe) dossierId: number,
    @Body(new ValidationPipe({ expectedType: AddComponentDto }))
    dto: AddComponentDto,
  ) {
    return this.dossiersService.addComponent(dossierId, dto);
  }

  @Delete(':dossierId/components/:componentId')
  removeComponent(
    @Param('dossierId', ParseIntPipe) dossierId: number,
    @Param('componentId', ParseIntPipe) componentId: number,
    @Query('accountId', ParseIntPipe) accountId: number,
  ) {
    return this.dossiersService.softDeleteComponent(
      dossierId,
      componentId,
      accountId,
    );
  }
}