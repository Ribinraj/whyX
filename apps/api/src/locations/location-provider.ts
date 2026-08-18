export interface NormalizedLocation {
  label: string;
  city: string | null;
  state: string | null;
  pincode: string | null;
  latitude: number;
  longitude: number;
}

export interface LocationSuggestion {
  placeId: string;
  label: string;
  primaryText: string;
  secondaryText: string | null;
}

export interface LocationProvider {
  reverseGeocode(latitude: number, longitude: number): Promise<NormalizedLocation>;
  autocomplete(input: string, sessionToken?: string): Promise<LocationSuggestion[]>;
  resolvePlace(placeId: string, sessionToken?: string): Promise<NormalizedLocation>;
}

export const LOCATION_PROVIDER = Symbol('LOCATION_PROVIDER');
