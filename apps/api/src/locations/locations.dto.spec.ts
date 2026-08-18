import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  AutocompleteQueryDto,
  PlaceParamsDto,
  ReverseGeocodeQueryDto,
} from './locations.dto';

describe('location lookup DTO validation', () => {
  it('transforms and accepts valid coordinates', async () => {
    const dto = plainToInstance(ReverseGeocodeQueryDto, {
      latitude: '12.2958',
      longitude: '76.6394',
    });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto).toEqual({ latitude: 12.2958, longitude: 76.6394 });
  });

  it.each([
    { latitude: '91', longitude: '76' },
    { latitude: '12', longitude: '181' },
    { latitude: 'not-a-number', longitude: '76' },
  ])('rejects invalid coordinates %#', async (input) => {
    const dto = plainToInstance(ReverseGeocodeQueryDto, input);
    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('requires a meaningful autocomplete input and safe session token', async () => {
    const tooShort = plainToInstance(AutocompleteQueryDto, { input: 'My' });
    const unsafeToken = plainToInstance(AutocompleteQueryDto, {
      input: 'Mysuru',
      sessionToken: 'bad token',
    });
    expect(await validate(tooShort)).not.toHaveLength(0);
    expect(await validate(unsafeToken)).not.toHaveLength(0);
  });

  it('rejects unsafe place IDs', async () => {
    const dto = plainToInstance(PlaceParamsDto, { placeId: '../../secret' });
    expect(await validate(dto)).not.toHaveLength(0);
  });
});
