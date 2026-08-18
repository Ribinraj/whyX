import { GoogleMapsLocationProvider } from './google-maps-location.provider';

describe('GoogleMapsLocationProvider', () => {
  const originalKey = process.env.GOOGLE_MAPS_SERVER_API_KEY;
  const provider = new GoogleMapsLocationProvider();

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GOOGLE_MAPS_SERVER_API_KEY;
    else process.env.GOOGLE_MAPS_SERVER_API_KEY = originalKey;
    jest.restoreAllMocks();
  });

  it('returns a safe manual-entry fallback when the server key is not configured', async () => {
    delete process.env.GOOGLE_MAPS_SERVER_API_KEY;
    await expect(provider.reverseGeocode(12.2958, 76.6394)).rejects.toMatchObject({
      response: expect.objectContaining({
        code: 'LOCATION_PROVIDER_UNAVAILABLE',
        message: expect.stringContaining('manually'),
      }),
    });
  });

  it('normalizes a Google reverse-geocoding result without exposing the key', async () => {
    process.env.GOOGLE_MAPS_SERVER_API_KEY = 'server-only-secret-key';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'OK',
          results: [
            {
              formatted_address: 'Vijayanagar, Mysuru, Karnataka 570017, India',
              address_components: [
                { long_name: 'Mysuru', short_name: 'Mysuru', types: ['locality'] },
                {
                  long_name: 'Karnataka',
                  short_name: 'KA',
                  types: ['administrative_area_level_1'],
                },
                { long_name: '570017', short_name: '570017', types: ['postal_code'] },
              ],
              geometry: { location: { lat: 12.326, lng: 76.61 } },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(provider.reverseGeocode(12.326, 76.61)).resolves.toEqual({
      label: 'Vijayanagar, Mysuru, Karnataka 570017, India',
      city: 'Mysuru',
      state: 'Karnataka',
      pincode: '570017',
      latitude: 12.326,
      longitude: 76.61,
    });
    const requested = fetchMock.mock.calls[0][0];
    expect(String(requested)).toContain('key=server-only-secret-key');
  });

  it('prefers a later reverse-geocoding result with a valid postal code', async () => {
    process.env.GOOGLE_MAPS_SERVER_API_KEY = 'server-only-secret-key';
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'OK',
          results: [
            {
              formatted_address: 'Kuvempu Nagara, Mysuru, Karnataka, India',
              address_components: [
                { long_name: 'Mysuru', short_name: 'Mysuru', types: ['locality'] },
                {
                  long_name: 'Karnataka',
                  short_name: 'KA',
                  types: ['administrative_area_level_1'],
                },
              ],
            },
            {
              formatted_address: 'Kuvempu Nagara, Mysuru, Karnataka 570023, India',
              address_components: [
                { long_name: 'Mysuru', short_name: 'Mysuru', types: ['locality'] },
                {
                  long_name: 'Karnataka',
                  short_name: 'KA',
                  types: ['administrative_area_level_1'],
                },
                { long_name: '570023', short_name: '570023', types: ['postal_code'] },
              ],
              geometry: { location: { lat: 12.2862, lng: 76.6307 } },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(provider.reverseGeocode(12.286184, 76.6307441)).resolves.toEqual({
      label: 'Kuvempu Nagara, Mysuru, Karnataka 570023, India',
      city: 'Mysuru',
      state: 'Karnataka',
      pincode: '570023',
      latitude: 12.2862,
      longitude: 76.6307,
    });
  });

  it('fills a locality Place Details postal code through coordinate reverse geocoding', async () => {
    process.env.GOOGLE_MAPS_SERVER_API_KEY = 'server-only-secret-key';
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 'ChIJKuvempuExample',
            formattedAddress: 'Kuvempu Nagara, Mysuru, Karnataka',
            location: { latitude: 12.286184, longitude: 76.6307441 },
            addressComponents: [
              { longText: 'Kuvempu Nagara', shortText: 'Kuvempu Nagara', types: ['sublocality'] },
              { longText: 'Mysuru', shortText: 'Mysuru', types: ['locality'] },
              {
                longText: 'Karnataka',
                shortText: 'KA',
                types: ['administrative_area_level_1'],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            status: 'OK',
            results: [
              {
                formatted_address: 'Kuvempu Nagara, Mysuru, Karnataka 570023, India',
                address_components: [
                  { long_name: 'Mysuru District', short_name: 'Mysuru', types: ['administrative_area_level_2'] },
                  {
                    long_name: 'Karnataka',
                    short_name: 'KA',
                    types: ['administrative_area_level_1'],
                  },
                  { long_name: '570023', short_name: '570023', types: ['postal_code'] },
                ],
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    await expect(
      provider.resolvePlace('ChIJKuvempuExample', 'whyx-session-token'),
    ).resolves.toEqual({
      label: 'Kuvempu Nagara, Mysuru, Karnataka',
      city: 'Mysuru',
      state: 'Karnataka',
      pincode: '570023',
      latitude: 12.286184,
      longitude: 76.6307441,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      'places.googleapis.com/v1/places/ChIJKuvempuExample',
    );
    expect(String(fetchMock.mock.calls[1][0])).toContain(
      'maps.googleapis.com/maps/api/geocode/json',
    );
    expect(String(fetchMock.mock.calls[1][0])).toContain('latlng=12.286184%2C76.6307441');
  });

  it('maps Places autocomplete responses to a transport-neutral contract', async () => {
    process.env.GOOGLE_MAPS_SERVER_API_KEY = 'server-only-secret-key';
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          suggestions: [
            {
              placePrediction: {
                placeId: 'ChIJWhyXExample',
                text: { text: 'Vijayanagar, Mysuru, Karnataka, India' },
                structuredFormat: {
                  mainText: { text: 'Vijayanagar' },
                  secondaryText: { text: 'Mysuru, Karnataka, India' },
                },
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    await expect(provider.autocomplete('Vijayanagar')).resolves.toEqual([
      {
        placeId: 'ChIJWhyXExample',
        label: 'Vijayanagar, Mysuru, Karnataka, India',
        primaryText: 'Vijayanagar',
        secondaryText: 'Mysuru, Karnataka, India',
      },
    ]);
  });
});
