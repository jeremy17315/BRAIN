import { BadRequestException } from '@nestjs/common';
import { assertCoherentDates } from './dates.js';

describe('assertCoherentDates', () => {
  it('accepte des dates absentes ou cohérentes', () => {
    expect(() => assertCoherentDates(null, null)).not.toThrow();
    expect(() => assertCoherentDates('2026-12-12', '2026-12-12')).not.toThrow();
  });

  it('refuse une date limite antérieure au début', () => {
    expect(() => assertCoherentDates('2026-12-13', '2026-12-12')).toThrow(
      BadRequestException,
    );
  });
});
