import { orderRepository } from '@/repositories';
import { Order, OrderStatus } from '@/types';
import { AppError } from '@/lib/utils/app-error';
import type { OrderStatus as ServerOrderStatus } from '@prisma/client';
import { ORDER_STATUS_TRANSITIONS, canTransition } from '@/lib/server/transitions';

export const adminOrderService = {
  getAllOrders(): Promise<Order[]> {
    return orderRepository.getAll();
  },

  async getOrderById(id: string): Promise<Order> {
    const order = await orderRepository.getById(id);
    if (!order) throw AppError.notFound('Order');
    return order;
  },

  /** Moves an order along the same transition table the API enforces; an invalid move is rejected. */
  async updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<Order> {
    const order = await orderRepository.getById(id);
    if (!order) throw AppError.notFound('Order');
    if (!canTransition(ORDER_STATUS_TRANSITIONS, order.orderStatus as ServerOrderStatus, status as ServerOrderStatus)) {
      throw AppError.conflict(`An order that is ${order.orderStatus} cannot move to ${status}`);
    }
    return orderRepository.updateStatus(id, status, note);
  },

  /**
   * Filter orders by status.
   */
  async getOrdersByStatus(status: OrderStatus): Promise<Order[]> {
    const all = await orderRepository.getAll();
    return all.filter((o) => o.orderStatus === status);
  },
};
