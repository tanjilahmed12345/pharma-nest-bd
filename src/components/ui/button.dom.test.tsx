import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, type ButtonVariant, type ButtonSize } from '@/components/ui/button';

describe('Button variants', () => {
  const cases: [ButtonVariant, string, string][] = [
    ['primary', 'bg-primary', 'text-primary-foreground'],
    ['secondary', 'bg-secondary', 'text-secondary-foreground'],
    ['danger', 'bg-danger', 'text-danger-foreground'],
    ['success', 'bg-success', 'text-success-foreground'],
    ['outline', 'border-border-strong', 'text-foreground'],
    ['ghost', 'bg-transparent', 'text-foreground'],
  ];

  it.each(cases)('%s uses token classes', (variant, bg, fg) => {
    render(<Button variant={variant}>Go</Button>);
    const el = screen.getByRole('button', { name: 'Go' });
    expect(el.className).toContain(bg);
    expect(el.className).toContain(fg);
    expect(el.dataset.variant).toBe(variant);
  });

  it('never hovers to a hardcoded palette colour (secondary used to turn green)', () => {
    for (const [variant] of cases) {
      const { unmount } = render(<Button variant={variant}>x</Button>);
      expect(screen.getByRole('button').className).not.toMatch(/(green|red|blue|amber)-\d{3}/);
      unmount();
    }
  });

  it('defines hover and active states for filled variants', () => {
    render(<Button variant="primary">Go</Button>);
    const cls = screen.getByRole('button').className;
    expect(cls).toContain('hover:bg-primary-dark');
    expect(cls).toContain('active:');
  });

  it('enforces a 44px (h-11) touch target on md, icon and coarse-pointer sm', () => {
    const sizes: [ButtonSize, string][] = [
      ['md', 'h-11'],
      ['icon', 'h-11'],
      ['sm', 'pointer-coarse:h-11'],
      ['lg', 'h-12'],
    ];
    for (const [size, cls] of sizes) {
      const { unmount } = render(<Button size={size}>x</Button>);
      expect(screen.getByRole('button').className).toContain(cls);
      unmount();
    }
    render(<Button size="icon" aria-label="Menu" />);
    expect(screen.getByRole('button', { name: 'Menu' }).className).toContain('w-11');
  });
});

describe('Button loading and disabled', () => {
  it('disables, marks aria-busy and shows a spinner while loading', async () => {
    const onClick = vi.fn();
    render(<Button isLoading onClick={onClick}>Save</Button>);
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.hasAttribute('disabled')).toBe(true);
    expect(el.getAttribute('aria-busy')).toBe('true');
    expect(el.querySelector('svg.animate-spin')).not.toBeNull();
    await userEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is not busy and has no spinner by default', () => {
    render(<Button>Save</Button>);
    const el = screen.getByRole('button', { name: 'Save' });
    expect(el.hasAttribute('aria-busy')).toBe(false);
    expect(el.querySelector('svg')).toBeNull();
  });

  it('does not fire onClick when disabled and applies disabled styling', async () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Nope</Button>);
    const el = screen.getByRole('button', { name: 'Nope' });
    await userEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
    expect(el.className).toContain('disabled:opacity-50');
  });

  it('supports fullWidth', () => {
    render(<Button fullWidth>Wide</Button>);
    expect(screen.getByRole('button').className).toContain('w-full');
  });
});
