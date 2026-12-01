import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Money, Price } from '@/components/ui/price';

describe('Money', () => {
  it('formats taka with two decimals and tabular numerals', () => {
    const { container } = render(<Money amount={1234.5} />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.textContent).toBe('৳1234.50');
    expect(el.className).toContain('tabular-nums');
  });

  it('prefixes a minus for discount lines', () => {
    const { container } = render(<Money amount={20} negative />);
    expect(container.textContent).toBe('-৳20.00');
  });
});

describe('Price', () => {
  it('shows a single tabular price when there is no discount', () => {
    const { container } = render(<Price price={100} />);
    expect(container.textContent).toBe('৳100.00');
    expect(container.querySelector('del')).toBeNull();
    expect(container.querySelectorAll('.tabular-nums').length).toBe(1);
  });

  it('shows the discounted price, the struck original and the percentage', () => {
    const { container } = render(<Price price={200} discountPrice={150} />);
    expect(container.querySelector('del')?.textContent).toContain('৳200.00');
    expect(container.textContent).toContain('৳150.00');
    expect(container.textContent).toContain('-25%');
    // screen-reader label so the struck price is not read as the current price
    expect(screen.getByText('Original price', { exact: false })).toBeTruthy();
  });

  it('ignores a discount that is not lower than the price', () => {
    const { container } = render(<Price price={100} discountPrice={100} />);
    expect(container.querySelector('del')).toBeNull();
  });

  it('can hide the percentage badge', () => {
    const { container } = render(<Price price={200} discountPrice={150} showBadge={false} />);
    expect(container.textContent).not.toContain('%');
  });
});
