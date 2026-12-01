/**
 * Pure district-based delivery rules (fee and ETA). No I/O and no framework
 * imports, so it is shared by the client checkout, the cart UI and, via
 * `computeTotals`, the server.
 *
 * Zones:
 * - Dhaka city (the Dhaka district): ৳60, same or next day.
 * - Dhaka division outskirts (every other district of the Dhaka division): ৳80, 1-2 days.
 * - Other divisions: ৳120, 2-4 days.
 *
 * The free-delivery threshold is NOT part of this table; it stays configurable
 * (StoreSetting / FREE_DELIVERY_THRESHOLD) and is applied by `computeTotals`.
 */
import { districts as GEO_DISTRICTS, divisions as GEO_DIVISIONS } from '@/lib/mock/seeds/bangladesh-geo';
import type { District } from '@/types';

export type DeliveryZone = 'dhaka_city' | 'dhaka_outskirts' | 'other_divisions';

export interface DeliveryZoneRule {
  /** Delivery charge in BDT. */
  fee: number;
  /** Earliest delivery in days (0 = same day). */
  minDays: number;
  /** Latest delivery in days. */
  maxDays: number;
  /** English label, for plain-text surfaces (WhatsApp, logs). UI uses i18n keys by zone. */
  etaLabel: string;
}

export const DELIVERY_ZONES: Readonly<Record<DeliveryZone, DeliveryZoneRule>> = {
  dhaka_city: { fee: 60, minDays: 0, maxDays: 1, etaLabel: 'Same or next day' },
  dhaka_outskirts: { fee: 80, minDays: 1, maxDays: 2, etaLabel: '1–2 days' },
  other_divisions: { fee: 120, minDays: 2, maxDays: 4, etaLabel: '2–4 days' },
};

export interface DeliveryQuote extends DeliveryZoneRule {
  zone: DeliveryZone;
  /** Canonical district name from the geo data. */
  district: string;
}

const DHAKA_DIVISION_ID = GEO_DIVISIONS.find((d) => d.name === 'Dhaka')?.id;
const DHAKA_CITY_DISTRICT = 'dhaka';

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+(district|zila|city)$/, '')
    .replace(/\s+/g, ' ');
}

/** All 64 districts (geo data), for pickers. */
export function listDistricts(): readonly District[] {
  return GEO_DISTRICTS;
}

/** Resolve a district by name (case-insensitive, Bangla or English) or by id. Null when unknown or empty. */
export function findDistrict(value: string | null | undefined): District | null {
  if (typeof value !== 'string') return null;
  const key = normalize(value);
  if (!key) return null;
  return (
    GEO_DISTRICTS.find(
      (d) => d.id.toLowerCase() === key || d.name.toLowerCase() === key || d.nameBn === value.trim(),
    ) ?? null
  );
}

export function getDeliveryZone(district: string | null | undefined): DeliveryZone | null {
  const found = findDistrict(district);
  if (!found) return null;
  if (found.name.toLowerCase() === DHAKA_CITY_DISTRICT && found.divisionId === DHAKA_DIVISION_ID) {
    return 'dhaka_city';
  }
  return found.divisionId === DHAKA_DIVISION_ID ? 'dhaka_outskirts' : 'other_divisions';
}

/** Fee and ETA for a district, or null when the district is missing or not recognised. */
export function getDeliveryQuote(district: string | null | undefined): DeliveryQuote | null {
  const found = findDistrict(district);
  const zone = getDeliveryZone(district);
  if (!found || !zone) return null;
  return { zone, district: found.name, ...DELIVERY_ZONES[zone] };
}
