import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order } from '@/types';
import { OrderStatus } from '@/types';

// The service talks to the localStorage-backed repository; it is replaced so
// these tests pin only the transition rules the service enforces.
const { getById, getAll, updateStatus } = vi.hoisted(() => ({
  getById: vi.fn(),
  getAll: vi.fn(),
  updateStatus: vi.fn(),
}));

vi.mock('@/repositories', () => ({
  orderRepository: { getById, getAll, updateStatus },
}));

import { adminOrderService } from '@/services/admin/admin-order.service';
import { AppError } from '@/lib/utils/app-error';

function order(id: string, orderStatus: OrderStatus): Order {
  return { id, orderStatus } as Order;
}

async function rejection(promise: Promise<unknown>): Promise<AppError> {
  try {
    await promise;
  } catch (err) {
    return err as AppError;
  }
  throw new Error('expected the promise to reject');
}

describe('adminOrderService.updateOrderStatus', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('rejects a move out of a terminal status (delivered to pending) without writing', async () => {
    getById.mockResolvedValue(order('o1', OrderStatus.DELIVERED));

    const err = await rejection(adminOrderService.updateOrderStatus('o1', OrderStatus.PENDING));

    expect(err).toBeInstanceOf(AppError);
    expect(err.code).toBe('CONFLICT');
    expect(err.statusCode).toBe(409);
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('rejects a move to the status the order already has without writing', async () => {
    getById.mockResolvedValue(order('o1', OrderStatus.PENDING));

    const err = await rejection(adminOrderService.updateOrderStatus('o1', OrderStatus.PENDING));

    expect(err.code).toBe('CONFLICT');
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('rejects skipping ahead of the table (pending to delivered)', async () => {
    getById.mockResolvedValue(order('o1', OrderStatus.PENDING));

    const err = await rejection(adminOrderService.updateOrderStatus('o1', OrderStatus.DELIVERED));

    expect(err.code).toBe('CONFLICT');
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('throws not found for an unknown id without writing', async () => {
    getById.mockResolvedValue(null);

    const err = await rejection(adminOrderService.updateOrderStatus('missing', OrderStatus.APPROVED));

    expect(err.code).toBe('NOT_FOUND');
    expect(err.statusCode).toBe(404);
    expect(getById).toHaveBeenCalledWith('missing');
    expect(updateStatus).not.toHaveBeenCalled();
  });

  it('applies a valid move through the repository and returns the updated order', async () => {
    const updated = order('o1', OrderStatus.APPROVED);
    getById.mockResolvedValue(order('o1', OrderStatus.PENDING));
    updateStatus.mockResolvedValue(updated);

    const result = await adminOrderService.updateOrderStatus('o1', OrderStatus.APPROVED, 'Checked');

    expect(updateStatus).toHaveBeenCalledTimes(1);
    expect(updateStatus).toHaveBeenCalledWith('o1', OrderStatus.APPROVED, 'Checked');
    expect(result).toBe(updated);
  });
});
