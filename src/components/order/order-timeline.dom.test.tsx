import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { OrderStatus } from '@/types';
import { OrderTimeline } from './order-timeline';
import { OrderTotals } from './order-totals';

describe('OrderTimeline', () => {
  const timeline = [
    { status: OrderStatus.SHIPPED, timestamp: '2025-03-02T15:00:00.000Z' },
    { status: OrderStatus.PENDING, timestamp: '2025-03-01T10:00:00.000Z', note: 'Placed online' },
  ];

  it('lists statuses oldest first and marks the last one as current', () => {
    render(<OrderTimeline timeline={timeline} />);
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('Pending');
    expect(items[0].textContent).toContain('Placed online');
    expect(items[1].textContent).toContain('Shipped');
    expect(items[0].getAttribute('aria-current')).toBeNull();
    expect(items[1].getAttribute('aria-current')).toBe('step');
  });

  it('draws a cancelled order with the danger colour', () => {
    render(<OrderTimeline timeline={[...timeline, { status: OrderStatus.CANCELLED, timestamp: '2025-03-03T00:00:00.000Z' }]} />);
    const current = screen.getAllByRole('listitem')[2];
    expect(current.textContent).toContain('Cancelled');
    expect(current.querySelector('.bg-danger')).not.toBeNull();
    expect(current.querySelector('.text-danger')).not.toBeNull();
  });

  it('says so when there are no updates', () => {
    render(<OrderTimeline timeline={[]} />);
    expect(screen.getByText(/no status updates/i)).toBeTruthy();
  });
});

describe('OrderTotals', () => {
  const item = { price: 100, discountPrice: 80, quantity: 2 } as never;

  it('shows subtotal, coupon, delivery, total and what was saved', () => {
    render(<OrderTotals order={{ items: [item], subtotal: 160, discount: 10, couponCode: 'PHARMA10', deliveryCharge: 60, total: 210 }} />);
    expect(screen.getByText('Coupon (PHARMA10)')).toBeTruthy();
    expect(screen.getByText('You saved').closest('div')!.textContent).toContain('50.00'); // 2 x 20 + 10
    expect(screen.getByText('Total').closest('div')!.textContent).toContain('210.00');
  });

  it('shows free delivery and omits "You saved" when nothing was discounted', () => {
    render(<OrderTotals order={{ items: [{ price: 100, quantity: 1 } as never], subtotal: 100, discount: 0, deliveryCharge: 0, total: 100 }} />);
    expect(screen.getByText('Free')).toBeTruthy();
    expect(screen.queryByText('You saved')).toBeNull();
    expect(screen.queryByText(/coupon/i)).toBeNull();
  });
});
