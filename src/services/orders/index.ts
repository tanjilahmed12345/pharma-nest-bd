import { orderRepository } from '@/repositories';
import { Order, OrderStatus } from '@/types';
import { AppError } from '@/lib/utils/app-error';
import { findOrderForTracking, toTrackedOrder, type TrackedOrder } from '@/lib/orders/track';

export const orderService = {
  getOrders(userId?: string): Promise<Order[]> {
    return orderRepository.getAll(userId);
  },

  async getOrderById(id: string): Promise<Order> {
    const order = await orderRepository.getById(id);
    if (!order) throw AppError.notFound('Order');
    return order;
  },

  async getOrderByNumber(orderNumber: string): Promise<Order> {
    const order = await orderRepository.getByOrderNumber(orderNumber);
    if (!order) throw AppError.notFound('Order');
    return order;
  },

  /**
   * Public tracking by order number + the phone on the shipping address (the same contract
   * as GET /api/orders/track). An unknown number and a wrong phone throw the same
   * not-found error so order numbers can not be probed. Returns the minimal public view.
   */
  async trackOrder(orderNumber: string, phone: string): Promise<TrackedOrder> {
    const orders = await orderRepository.getAll();
    const order = findOrderForTracking(orders, orderNumber, phone);
    if (!order) throw AppError.notFound('Order');
    return toTrackedOrder(order);
  },

  updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<Order> {
    return orderRepository.updateStatus(id, status, note);
  },
};
