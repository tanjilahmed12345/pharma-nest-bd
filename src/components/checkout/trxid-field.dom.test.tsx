import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PaymentMethod } from '@/types';
import { TrxIdField } from './trxid-field';

function Harness({ method = PaymentMethod.BKASH }: { method?: PaymentMethod }) {
  const [value, setValue] = useState('');
  return <TrxIdField method={method} value={value} onChange={setValue} />;
}

const input = () => screen.getByLabelText(/transaction id/i) as HTMLInputElement;

describe('TrxIdField', () => {
  it('shows the steps and an example for the chosen wallet', () => {
    render(<Harness method={PaymentMethod.NAGAD} />);
    expect(screen.getByText(/how to find your trxid/i)).toBeTruthy();
    expect(screen.getAllByText(/Nagad/).length).toBeGreaterThan(0);
    expect(screen.getByText('71BX9K4M2D')).toBeTruthy();
  });

  it('upper-cases what is typed and drops spaces', () => {
    render(<Harness />);
    fireEvent.change(input(), { target: { value: '8n7a 6d5e e3' } });
    expect(input().value).toBe('8N7A6D5EE3');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('flags a too-short ID and clears the message once it is valid', () => {
    render(<Harness />);
    fireEvent.change(input(), { target: { value: 'ab12' } });
    expect(screen.getByRole('alert').textContent).toMatch(/8 to 20/);
    expect(input().getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(input(), { target: { value: 'ab123456' } });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('flags symbols', () => {
    render(<Harness />);
    fireEvent.change(input(), { target: { value: 'AB-1234567' } });
    expect(screen.getByRole('alert').textContent).toMatch(/letters and digits/);
  });

  it('asks for the ID after the field is left empty', () => {
    render(<Harness />);
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.blur(input());
    expect(screen.getByRole('alert').textContent).toMatch(/enter the transaction id/i);
  });
});
