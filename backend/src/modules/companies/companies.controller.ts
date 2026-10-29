import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CompaniesService } from './companies.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get()
  findAll(
    @Query('category') category?: string,
    @Query('country') country?: string,
    @Query('industry') industry?: string,
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.companiesService.findAll({
      category,
      country,
      industry,
      q,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Get('categories')
  categories() {
    return this.companiesService.categories();
  }

  @Get('countries')
  countries() {
    return this.companiesService.countries();
  }

  @Get('stats')
  stats() {
    return this.companiesService.stats();
  }
}
