import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthPrincipal } from '../common/types/auth-principal';
import {
  AutocompleteQueryDto,
  CityQueryDto,
  CreateAddressDto,
  PlaceParamsDto,
  ResolvePlaceQueryDto,
  ReverseGeocodeQueryDto,
  UpdateAddressDto,
} from './locations.dto';
import { LocationsService } from './locations.service';

@ApiTags('Locations')
@Controller('locations')
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}

  @Public()
  @Get('states')
  states() {
    return this.locations.listStates();
  }

  @Public()
  @Get('cities')
  cities(@Query() query: CityQueryDto) {
    return this.locations.listCities(query.stateCode);
  }

  @Public()
  @Get('pincodes')
  pincodes(@Query('citySlug') citySlug?: string) {
    return this.locations.listPincodes(citySlug);
  }

  @Public()
  @Get('pincodes/:pincode/serviceability')
  serviceability(@Param('pincode') pincode: string) {
    return this.locations.serviceability(pincode);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('reverse-geocode')
  reverseGeocode(@Query() query: ReverseGeocodeQueryDto) {
    return this.locations.reverseGeocode(query.latitude, query.longitude);
  }

  @Public()
  @Throttle({ default: { limit: 40, ttl: 60_000 } })
  @Get('autocomplete')
  autocomplete(@Query() query: AutocompleteQueryDto) {
    return this.locations.autocomplete(query.input, query.sessionToken);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('places/:placeId')
  resolvePlace(@Param() params: PlaceParamsDto, @Query() query: ResolvePlaceQueryDto) {
    return this.locations.resolvePlace(params.placeId, query.sessionToken);
  }
}

@ApiTags('Customer addresses')
@ApiBearerAuth()
@Controller('customers/me/addresses')
export class CustomerAddressesController {
  constructor(private readonly locations: LocationsService) {}

  @Get()
  list(@CurrentUser() principal: AuthPrincipal) {
    return this.locations.listAddresses(principal);
  }

  @Post()
  create(@CurrentUser() principal: AuthPrincipal, @Body() dto: CreateAddressDto) {
    return this.locations.createAddress(principal, dto);
  }

  @Patch(':id')
  update(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string, @Body() dto: UpdateAddressDto) {
    return this.locations.updateAddress(principal, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() principal: AuthPrincipal, @Param('id') id: string) {
    return this.locations.removeAddress(principal, id);
  }
}
