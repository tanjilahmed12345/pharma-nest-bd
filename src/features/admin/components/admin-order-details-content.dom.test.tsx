import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { OrderStatus, PaymentMethod, PaymentStatus, type Order } from '@/types';
import { AppError } from '@/lib/utils/app-error';
import { useToastStore } from '@/store/toast.store';

const getOrderById = vi.fn();
const updateOrderStatus = vi.fn();

vi.mock('@/services/admin', () => ({
  adminOrderService: {
    getOrderById: (...a: unknown[]) => getOrderById(...a),
    updateOrderStatus: (...a: unknown[]) => updateOrderStatus(...a),
  },
}));

const { AdminOrderDetailsContent } = await import('./admin-order-details-content');

function order(orderStatus: OrderStatus): Order {
  return {
    id: 'o1',
    orderNumber: 'PN-0001',
    userId: 'u1',
    items: [],
    shippingAddress: {
      id: 'a',
      userId: 'u1',
      label: 'Home',
      fullName: 'Rahim',
      phone: '01700000000',
      division: 'Dhaka',
      district: 'Dhaka',
      area: 'Mirpur',
      addressLine: 'Road 1',
      houseFlat: '12',
      isDefault: true,
    } as unknown as Order['shippingAddress'],
    paymentMethod: PaymentMethod.COD,
    paymentStatus: PaymentStatus.COD_PENDING,
    orderStatus,
    statusTimeline: [{ status: orderStatus, timestamp: '2026-05-01T10:00:00.000Z', note: 'Order placed' }],
    subtotal: 100,
    deliveryCharge: 60,
    discount: 0,
    total: 160,
    createdAt: '2026-05-01T10:00:00.000Z',
    updatedAt: '2026-05-01T10:00:00.000Z',
  };
}

const actionNames = () =>
  screen
    .queryAllByRole('button')
    .map((b) => b.textContent?.trim())
    .filter((t) => t && /^(Mark as|Cancel order|Reject order)/.test(t));

beforeEach(() => {
  vi.clearAllMocks();
  useToastStore.setState({ toasts: [] });
});

describe('AdminOrderDetailsContent', () => {
  it('only offers the valid next statuses from the transition table', async () => {
    getOrderById.mockResolvedValue(order(OrderStatus.PACKED));
    render(<AdminOrderDetailsContent orderId="o1" />);
    await screen.findByText('PN-0001');
    expect(actionNames()).toEqual(['Mark as Shipped', 'Cancel order']);
  });

  it('offers Approve / Processing / Cancel / Reject for a pending order, but not Delivered', async () => {
    getOrderById.mockResolvedValue(order(OrderStatus.PENDING));
    render(<AdminOrderDetailsContent orderId="o1" />);
    await screen.findByText('PN-0001');
    expect(actionNames()).toEqual(['Mark as Approved', 'Mark as Processing', 'Cancel order', 'Reject order']);
  });

  it('offers nothing for a delivered order and explains why', async () => {
    getOrderById.mockResolvedValue(order(OrderStatus.DELIVERED));
    render(<AdminOrderDetailsContent orderId="o1" />);
    await screen.findByText('PN-0001');
    expect(actionNames()).toEqual([]);
    expect(screen.getByText(/can no longer change/)).toBeTruthy();
  });

  it('renders the timeline with the current step and upcoming steps', async () => {
    getOrderById.mockResolvedValue(order(OrderStatus.PROCESSING));
    render(<AdminOrderDetailsContent orderId="o1" />);
    const list = await screen.findByRole('list', { name: 'Order status timeline' });
    const items = within(list).getAllByRole('listitem');
    expect(items[0].getAttribute('aria-current')).toBe('step');
    expect(list.textContent).toContain('Delivered');
    expect(list.textContent).toContain('(upcoming)');
  });

  it('advances a status immediately with a success toast and refetches', async () => {
    getOrderById.mockResolvedValueOnce(order(OrderStatus.PACKED)).mockResolvedValue(order(OrderStatus.SHIPPED));
    updateOrderStatus.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AdminOrderDetailsContent orderId="o1" />);
    await user.click(await screen.findByRole('button', { name: 'Mark as Shipped' }));

    await waitFor(() => expect(updateOrderStatus).toHaveBeenCalledWith('o1', OrderStatus.SHIPPED, expect.any(String)));
    await waitFor(() => expect(actionNames()).toEqual(['Mark as Out for Delivery', 'Mark as Delivered', 'Cancel order']));
    expect(useToastStore.getState().toasts.some((t) => t.type === 'success')).toBe(true);
  });

  it('asks for confirmation before cancelling', async () => {
    getOrderById.mockResolvedValue(order(OrderStatus.PACKED));
    updateOrderStatus.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AdminOrderDetailsContent orderId="o1" />);
    await user.click(await screen.findByRole('button', { name: 'Cancel order' }));

    const dialog = screen.getByRole('alertdialog', { name: 'Cancel this order?' });
    expect(updateOrderStatus).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Keep order' }));
    expect(updateOrderStatus).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Cancel order' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel order' }));
    await waitFor(() => expect(updateOrderStatus).toHaveBeenCalledWith('o1', OrderStatus.CANCELLED, expect.any(String)));
  });

  it('toasts an error when the update fails', async () => {
    getOrderById.mockResolvedValue(order(OrderStatus.PACKED));
    updateOrderStatus.mockRejectedValue(new Error('nope'));
    const user = userEvent.setup();
    render(<AdminOrderDetailsContent orderId="o1" />);
    await user.click(await screen.findByRole('button', { name: 'Mark as Shipped' }));
    await waitFor(() => expect(useToastStore.getState().toasts.some((t) => t.type === 'error')).toBe(true));
  });

  it('shows not-found for a missing order and a retry for other failures', async () => {
    getOrderById.mockRejectedValueOnce(AppError.notFound('Order'));
    const { unmount } = render(<AdminOrderDetailsContent orderId="missing" />);
    await screen.findByText('Order not found');
    expect(screen.getByRole('link', { name: 'Back to Orders' })).toBeTruthy();
    unmount();

    getOrderById.mockRejectedValueOnce(new Error('network'));
    getOrderById.mockResolvedValue(order(OrderStatus.PENDING));
    const user = userEvent.setup();
    render(<AdminOrderDetailsContent orderId="o1" />);
    expect((await screen.findByRole('alert')).textContent).toContain('Could not load this order');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('PN-0001');
  });
});
