import { describe, expect, it } from 'vitest';
import { DELIVERY_ZONES, findDistrict, getDeliveryQuote, getDeliveryZone, listDistricts } from '@/lib/delivery';

describe('delivery zones', () => {
  it('Dhaka city: 60 taka, same or next day', () => {
    expect(getDeliveryQuote('Dhaka')).toMatchObject({
      zone: 'dhaka_city',
      fee: 60,
      minDays: 0,
      maxDays: 1,
      etaLabel: 'Same or next day',
      district: 'Dhaka',
    });
  });

  it.each(['Gazipur', 'Narayanganj', 'Tangail', 'Faridpur', 'Narsingdi'])(
    'Dhaka division outskirts (%s): 80 taka, 1-2 days',
    (district) => {
      expect(getDeliveryQuote(district)).toMatchObject({ zone: 'dhaka_outskirts', fee: 80, minDays: 1, maxDays: 2 });
    },
  );

  it.each(['Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barisal', 'Rangpur', 'Mymensingh', 'Bandarban'])(
    'other divisions (%s): 120 taka, 2-4 days',
    (district) => {
      expect(getDeliveryQuote(district)).toMatchObject({ zone: 'other_divisions', fee: 120, minDays: 2, maxDays: 4 });
    },
  );

  it('classifies all 64 districts into exactly one of the three zones', () => {
    const all = listDistricts();
    expect(all).toHaveLength(64);
    const counts = { dhaka_city: 0, dhaka_outskirts: 0, other_divisions: 0 };
    for (const d of all) {
      const zone = getDeliveryZone(d.name);
      expect(zone, d.name).not.toBeNull();
      counts[zone!]++;
    }
    expect(counts).toEqual({ dhaka_city: 1, dhaka_outskirts: 12, other_divisions: 51 });
  });

  it('matches case-insensitively, trims, and accepts id, Bangla name and a "city" suffix', () => {
    expect(getDeliveryZone('  dHaKa ')).toBe('dhaka_city');
    expect(getDeliveryZone('Dhaka City')).toBe('dhaka_city');
    expect(getDeliveryZone('ঢাকা')).toBe('dhaka_city');
    expect(findDistrict('dist-47')?.name).toBe('Dhaka');
    expect(getDeliveryZone('sylhet')).toBe('other_divisions');
  });

  it('returns null for missing or unknown districts so callers keep the default fee', () => {
    expect(getDeliveryQuote(undefined)).toBeNull();
    expect(getDeliveryQuote(null)).toBeNull();
    expect(getDeliveryQuote('')).toBeNull();
    expect(getDeliveryQuote('   ')).toBeNull();
    expect(getDeliveryQuote('Atlantis')).toBeNull();
  });

  it('exposes the fee table', () => {
    expect(Object.values(DELIVERY_ZONES).map((z) => z.fee)).toEqual([60, 80, 120]);
  });
});
