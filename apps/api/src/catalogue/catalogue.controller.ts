import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { CatalogueQueryDto, ServiceDetailQueryDto } from './catalogue.dto';
import { CatalogueService } from './catalogue.service';

@ApiTags('Catalogue')
@Public()
@Controller()
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Get('categories')
  categories(@Query() query: ServiceDetailQueryDto) {
    return this.catalogue.categories(query.pincode);
  }

  @Get('categories/:slug')
  category(@Param('slug') slug: string, @Query() query: ServiceDetailQueryDto) {
    return this.catalogue.category(slug, query.pincode);
  }

  @Get('services')
  services(@Query() query: CatalogueQueryDto) {
    return this.catalogue.services(query);
  }

  @Get('services/:slug')
  service(@Param('slug') slug: string, @Query() query: ServiceDetailQueryDto) {
    return this.catalogue.service(slug, query.pincode);
  }
}
