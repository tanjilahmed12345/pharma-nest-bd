import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { initializeMockDatabase } from '@/lib/mock/seed-initializer';
import { HEALTH_CONCERNS } from '@/lib/constants/storefront';
import { COUPONS } from '@/lib/pricing';
import { catalogService } from '@/services/catalog';
import { orderService } from '@/services/orders';
import { reviewService } from '@/services/review';
import { useUIStore } from '@/store/ui.store';
import { useLanguageStore } from '@/store/language.store';
import { rankBestSellers } from './best-sellers';
import { getConcernHref } from './health-concerns';
import { OffersStrip } from './offers-strip';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

import { HomePageContent } from '@/features/home/components/home-page-content';

beforeEach(() => {
  localStorage.clear();
  initializeMockDatabase();
  useLanguageStore.setState({ locale: 'en' });
  useUIStore.setState({ isDataReady: true });
});

describe('health concern chips', () => {
  it.each(HEALTH_CONCERNS.map((c) => [c.id, c] as const))('%s leads to products in the seed', async (_id, concern) => {
    const categories = await catalogService.getActiveCategories();
    const href = getConcernHref(concern, categories);
    const url = new URL(href, 'http://x');
    const category = url.searchParams.get('category');
    const q = url.searchParams.get('q');
    const found = category
      ? (await catalogService.getProductsByCategory(category)).data
      : await catalogService.searchProducts(q!);
    expect(found.length).toBeGreaterThan(0);
  });
});

describe('best sellers on the seed', () => {
  it('has enough signal to fill the row', async () => {
    const [all, orders] = await Promise.all([catalogService.getProducts({ pageSize: 500 }), orderService.getOrders()]);
    const ranked = rankBestSellers(all.data, orders, (id) => reviewService.getReviewSummary(id).totalReviews);
    expect(ranked.length).toBeGreaterThanOrEqual(4);
  });
});

describe('OffersStrip', () => {
  it('shows every coupon from the shared pricing rules and copies a code', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<OffersStrip />);
    for (const [code, rule] of Object.entries(COUPONS)) {
      expect(screen.getByText(code)).toBeTruthy();
      expect(screen.getAllByText(new RegExp(`৳${rule.discount} off`)).length).toBeGreaterThan(0);
    }
    await user.click(screen.getByRole('button', { name: 'Copy coupon code WELCOME50' }));
    expect(writeText).toHaveBeenCalledWith('WELCOME50');
  });
});

describe('HomePageContent', () => {
  it('renders the hero, CTAs and the main sections from the seed', async () => {
    render(<HomePageContent />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Trusted Online Pharmacy');
    expect(screen.getAllByRole('combobox').length).toBeGreaterThan(0);

    const call = screen.getByRole('link', { name: /Call pharmacist/ });
    expect(call.getAttribute('href')).toMatch(/^tel:\+?\d{6,}$/);
    const whatsapp = screen.getByRole('link', { name: 'Order on WhatsApp' });
    expect(whatsapp.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    const uploads = screen.getAllByRole('link', { name: 'Upload Prescription' });
    expect(uploads.length).toBeGreaterThan(0);
    expect(uploads.every((a) => a.getAttribute('href') === '/upload-prescription')).toBe(true);

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Best Sellers' })).toBeTruthy());
    for (const name of ['Shop by Category', 'Offers and coupons', 'Shop by health concern', 'Featured Products', 'How it works', 'Frequently Asked Questions']) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
    expect(screen.getAllByText('Delivery across Bangladesh').length).toBeGreaterThan(0);
  });

  it('shows the Bangla copy when the locale is bn', async () => {
    useLanguageStore.setState({ locale: 'bn' });
    render(<HomePageContent />);
    expect(screen.getAllByText('সারা বাংলাদেশে ডেলিভারি').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: 'কীভাবে কাজ করে' })).toBeTruthy();
  });

  it('FAQ items toggle with aria-expanded', async () => {
    const user = userEvent.setup();
    render(<HomePageContent />);
    const q = screen.getByRole('button', { name: /How do I order medicines online/ });
    expect(q.getAttribute('aria-expanded')).toBe('false');
    await user.click(q);
    expect(q.getAttribute('aria-expanded')).toBe('true');
    const panel = document.getElementById(q.getAttribute('aria-controls')!)!;
    expect(within(panel).getByText(/Browse our catalog/)).toBeTruthy();
  });
});
