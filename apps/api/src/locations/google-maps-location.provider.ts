import {
  GatewayTimeoutException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  LocationProvider,
  LocationSuggestion,
  NormalizedLocation,
} from './location-provider';

interface LegacyAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface LegacyGeocodeResult {
  formatted_address: string;
  address_components: LegacyAddressComponent[];
  geometry?: { location?: { lat: number; lng: number } };
}

interface LegacyGeocodeResponse {
  status: string;
  results?: LegacyGeocodeResult[];
}

interface PlacesAutocompleteResponse {
  suggestions?: Array<{
    placePrediction?: {
      placeId?: string;
      text?: { text?: string };
      structuredFormat?: {
        mainText?: { text?: string };
        secondaryText?: { text?: string };
      };
    };
  }>;
}

interface PlaceDetailsResponse {
  id?: string;
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  addressComponents?: Array<{
    longText?: string;
    shortText?: string;
    types?: string[];
  }>;
}

@Injectable()
export class GoogleMapsLocationProvider implements LocationProvider {
  private readonly requestTimeoutMs = 5_000;

  async reverseGeocode(latitude: number, longitude: number): Promise<NormalizedLocation> {
    const key = this.requireKey();
    return this.reverseGeocodeWithKey(latitude, longitude, key);
  }

  private async reverseGeocodeWithKey(
    latitude: number,
    longitude: number,
    key: string,
  ): Promise<NormalizedLocation> {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('latlng', `${latitude},${longitude}`);
    url.searchParams.set('language', 'en');
    url.searchParams.set('region', 'in');
    url.searchParams.set('key', key);
    const response = await this.request<LegacyGeocodeResponse>(url, { method: 'GET' });
    if (response.status === 'ZERO_RESULTS') {
      throw new NotFoundException({
        code: 'LOCATION_NOT_FOUND',
        message: 'No address could be resolved for these coordinates.',
      });
    }
    if (response.status !== 'OK') this.providerFailure();
    if (!response.results?.length) {
      throw new NotFoundException({
        code: 'LOCATION_NOT_FOUND',
        message: 'No address could be resolved for these coordinates.',
      });
    }
    const result = this.preferredReverseGeocodeResult(response.results);
    const resolvedLatitude = result.geometry?.location?.lat ?? latitude;
    const resolvedLongitude = result.geometry?.location?.lng ?? longitude;
    return this.normalizeLegacy(
      result.formatted_address,
      result.address_components,
      resolvedLatitude,
      resolvedLongitude,
    );
  }

  async autocomplete(input: string, sessionToken?: string): Promise<LocationSuggestion[]> {
    const key = this.requireKey();
    const response = await this.request<PlacesAutocompleteResponse>(
      new URL('https://places.googleapis.com/v1/places:autocomplete'),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask':
            'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat.mainText.text,suggestions.placePrediction.structuredFormat.secondaryText.text',
        },
        body: JSON.stringify({
          input,
          includedRegionCodes: ['in'],
          languageCode: 'en',
          regionCode: 'IN',
          ...(sessionToken ? { sessionToken } : {}),
        }),
      },
    );

    return (response.suggestions ?? []).flatMap((suggestion) => {
      const prediction = suggestion.placePrediction;
      const placeId = prediction?.placeId;
      const label = prediction?.text?.text;
      if (!placeId || !label) return [];
      return [
        {
          placeId,
          label,
          primaryText: prediction.structuredFormat?.mainText?.text ?? label,
          secondaryText: prediction.structuredFormat?.secondaryText?.text ?? null,
        },
      ];
    });
  }

  async resolvePlace(placeId: string, sessionToken?: string): Promise<NormalizedLocation> {
    const key = this.requireKey();
    const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
    url.searchParams.set('languageCode', 'en');
    url.searchParams.set('regionCode', 'IN');
    if (sessionToken) url.searchParams.set('sessionToken', sessionToken);
    const place = await this.request<PlaceDetailsResponse>(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'id,formattedAddress,addressComponents,location',
      },
    });
    const latitude = place.location?.latitude;
    const longitude = place.location?.longitude;
    if (
      !place.formattedAddress ||
      !place.addressComponents ||
      latitude === undefined ||
      longitude === undefined
    ) {
      throw new NotFoundException({
        code: 'LOCATION_NOT_FOUND',
        message: 'The selected place could not be resolved.',
      });
    }
    const selected = this.normalizeNew(
      place.formattedAddress,
      place.addressComponents,
      latitude,
      longitude,
    );
    if (selected.pincode) return selected;

    // Locality and neighbourhood Place Details frequently omit postal_code.
    // Resolve the coordinates directly without re-entering resolvePlace, then
    // retain the customer's selected place identity while filling its gaps.
    const geocoded = await this.reverseGeocodeWithKey(latitude, longitude, key);
    return {
      ...selected,
      city: selected.city ?? geocoded.city,
      state: selected.state ?? geocoded.state,
      pincode: geocoded.pincode,
    };
  }

  private preferredReverseGeocodeResult(
    results: LegacyGeocodeResult[],
  ): LegacyGeocodeResult {
    return (
      results.find((result) => this.componentPincode(result.address_components)) ??
      results.find((result) => this.formattedAddressPincode(result.formatted_address)) ??
      results[0]
    );
  }

  private normalizeLegacy(
    label: string,
    components: LegacyAddressComponent[],
    latitude: number,
    longitude: number,
  ): NormalizedLocation {
    const value = (types: string[]): string | null => {
      const component = components.find((candidate) =>
        types.some((type) => candidate.types.includes(type)),
      );
      return this.clean(component?.long_name);
    };
    return {
      label,
      city: value([
        'locality',
        'postal_town',
        'administrative_area_level_3',
        'administrative_area_level_2',
      ]),
      state: value(['administrative_area_level_1']),
      pincode:
        this.componentPincode(components) ?? this.formattedAddressPincode(label),
      latitude,
      longitude,
    };
  }

  private normalizeNew(
    label: string,
    components: NonNullable<PlaceDetailsResponse['addressComponents']>,
    latitude: number,
    longitude: number,
  ): NormalizedLocation {
    const value = (types: string[]): string | null => {
      const component = components.find((candidate) =>
        types.some((type) => candidate.types?.includes(type)),
      );
      return this.clean(component?.longText);
    };
    return {
      label,
      city: value([
        'locality',
        'postal_town',
        'administrative_area_level_3',
        'administrative_area_level_2',
      ]),
      state: value(['administrative_area_level_1']),
      pincode: this.validPincode(value(['postal_code'])),
      latitude,
      longitude,
    };
  }

  private componentPincode(components: LegacyAddressComponent[]): string | null {
    const component = components.find((candidate) => candidate.types.includes('postal_code'));
    return this.validPincode(component?.long_name) ?? this.validPincode(component?.short_name);
  }

  private formattedAddressPincode(label: string): string | null {
    const candidates = [...label.matchAll(/\b([1-9]\d{5})\b/g)].map((match) => match[1]);
    const unique = [...new Set(candidates)];
    return unique.length === 1 ? unique[0] : null;
  }

  private validPincode(value: string | null | undefined): string | null {
    const normalized = this.clean(value);
    return normalized && /^[1-9]\d{5}$/.test(normalized) ? normalized : null;
  }

  private clean(value: string | null | undefined): string | null {
    const normalized = value?.trim();
    return normalized ? normalized : null;
  }

  private async request<T>(url: URL, init: RequestInit): Promise<T> {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(this.requestTimeoutMs),
      });
      if (!response.ok) this.providerFailure();
      return (await response.json()) as T;
    } catch (error) {
      if (
        error instanceof ServiceUnavailableException ||
        error instanceof NotFoundException ||
        error instanceof GatewayTimeoutException
      ) {
        throw error;
      }
      if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
        throw new GatewayTimeoutException({
          code: 'LOCATION_PROVIDER_TIMEOUT',
          message: 'The location provider did not respond in time.',
        });
      }
      this.providerFailure();
    }
  }

  private requireKey(): string {
    const key = process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim();
    if (!key) {
      throw new ServiceUnavailableException({
        code: 'LOCATION_PROVIDER_UNAVAILABLE',
        message: 'Address lookup is temporarily unavailable. Enter your address and pincode manually.',
      });
    }
    return key;
  }

  private providerFailure(): never {
    throw new ServiceUnavailableException({
      code: 'LOCATION_PROVIDER_UNAVAILABLE',
      message: 'Address lookup is temporarily unavailable. Enter your address and pincode manually.',
    });
  }
}
