import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AddressForm } from './address-form';

const saved = {
  fullName: 'Abdur Rahim',
  phone: '01712345678',
  division: 'Dhaka',
  district: 'Dhaka',
  upazila: 'Savar',
  postcode: '1205',
  area: 'Dhanmondi',
  addressLine: 'Road 5, House 12',
  houseFlat: 'Flat 3B',
};

const select = (name: RegExp) => screen.getByLabelText(name) as HTMLSelectElement;

describe('AddressForm dependent selects', () => {
  it('keeps the saved district and upazila when editing an existing address', async () => {
    render(<AddressForm defaultValues={saved} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    // Give any mount-time effect a chance to run before asserting.
    await waitFor(() => expect(select(/^division/i).value).toBe('Dhaka'));
    expect(select(/^district/i).value).toBe('Dhaka');
    expect(select(/upazila/i).value).toBe('Savar');
  });

  it('submits an unchanged edit with the original district', async () => {
    const onSubmit = vi.fn();
    render(<AddressForm defaultValues={saved} onSubmit={onSubmit} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /save address/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ division: 'Dhaka', district: 'Dhaka', upazila: 'Savar' });
  });

  it('clears district and upazila when the user picks a different division', async () => {
    render(<AddressForm defaultValues={saved} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    fireEvent.change(select(/^division/i), { target: { value: 'Chattagram' } });
    await waitFor(() => expect(select(/^division/i).value).toBe('Chattagram'));
    expect(select(/^district/i).value).toBe('');
    expect(select(/upazila/i).value).toBe('');
  });

  it('clears only the upazila when the user picks a different district in the same division', async () => {
    render(<AddressForm defaultValues={saved} onSubmit={vi.fn()} onCancel={vi.fn()} />);
    const districts = Array.from(select(/^district/i).options).map((o) => o.value).filter((v) => v && v !== 'Dhaka');
    expect(districts.length).toBeGreaterThan(0);
    fireEvent.change(select(/^district/i), { target: { value: districts[0] } });
    await waitFor(() => expect(select(/^district/i).value).toBe(districts[0]));
    expect(select(/upazila/i).value).toBe('');
    expect(select(/^division/i).value).toBe('Dhaka');
  });

  it('starts empty with the dependent selects disabled for a new address', () => {
    render(<AddressForm onSubmit={vi.fn()} onCancel={vi.fn()} />);
    expect(select(/^division/i).value).toBe('');
    expect(select(/^district/i).disabled).toBe(true);
    expect(select(/upazila/i).disabled).toBe(true);
  });
});
