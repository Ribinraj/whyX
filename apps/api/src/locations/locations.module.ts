import { Module } from '@nestjs/common';
import { CustomerAddressesController, LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';
import { GoogleMapsLocationProvider } from './google-maps-location.provider';
import { LOCATION_PROVIDER } from './location-provider';

@Module({
  controllers: [LocationsController, CustomerAddressesController],
  providers: [
    LocationsService,
    GoogleMapsLocationProvider,
    { provide: LOCATION_PROVIDER, useExisting: GoogleMapsLocationProvider },
  ],
  exports: [LocationsService],
})
export class LocationsModule {}
