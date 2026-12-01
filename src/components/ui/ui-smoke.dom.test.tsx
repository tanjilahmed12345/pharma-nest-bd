import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

// Smoke tests that prove the happy-dom + RTL + user-event setup works.
describe('dom test setup', () => {
  it('renders an Alert with role=alert, title and body', () => {
    render(<Alert variant="danger" title="Oops">Something failed</Alert>);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Oops');
    expect(alert.textContent).toContain('Something failed');
  });

  it('fires onClick via user-event', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Save</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('cleans up between tests (previous render is gone)', () => {
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
