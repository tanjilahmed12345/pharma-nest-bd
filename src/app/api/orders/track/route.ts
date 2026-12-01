import { NextRequest } from 'next/server';
import { prisma } from '@/lib/db';
import { successResponse, errorResponse } from '@/lib/api-utils';
import { getClientIp, handleRouteError } from '@/lib/server/http';
import { trackRateLimiter } from '@/lib/server/limiters';
import { ORDER_NUMBER_PATTERN } from '@/lib/server/order-number';
import { phonesMatch } from '@/lib/server/phone';

const NOT_FOUND_MESSAGE = 'No order found for that order number and phone';

/**
 * Public order tracking. Both the order number and the phone on the shipping
 * address are required; a wrong phone and an unknown order number are
 * indistinguishable (same 404), so order numbers cannot be probed. The view is
 * deliberately minimal: no internal ids, prices, addresses or staff notes.
 */
export async function GET(request: NextRequest) {
  try {
    const limit = trackRateLimiter.hit(getClientIp(request));
    if (!limit.allowed) {
      const response = errorResponse('Too many requests. Please try again later.', 429);
      response.headers.set('Retry-After', String(limit.retryAfterSeconds));
      return response;
    }

    const orderNumber = (request.nextUrl.searchParams.get('orderNumber') ?? '').trim().toUpperCase();
    const phone = (request.nextUrl.searchParams.get('phone') ?? '').trim();

    if (!orderNumber || !phone) {
      return errorResponse('Order number and phone number are required', 400);
    }
    if (!ORDER_NUMBER_PATTERN.test(orderNumber) || phone.length > 20) {
      return errorResponse(NOT_FOUND_MESSAGE, 404);
    }

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      select: {
        orderNumber: true,
        orderStatus: true,
        createdAt: true,
        items: { select: { productName: true, quantity: true } },
        statusTimeline: { select: { status: true, timestamp: true }, orderBy: { timestamp: 'desc' } },
        shippingAddress: { select: { phone: true } },
      },
    });

    if (!order || !phonesMatch(phone, order.shippingAddress.phone)) {
      return errorResponse(NOT_FOUND_MESSAGE, 404);
    }

    return successResponse({
      orderNumber: order.orderNumber,
      status: order.orderStatus,
      placedAt: order.createdAt,
      // Mapped field by field so a future select change cannot leak extra columns.
      timeline: order.statusTimeline.map(({ status, timestamp }) => ({ status, timestamp })),
      items: order.items.map(({ productName, quantity }) => ({ productName, quantity })),
    });
  } catch (error) {
    return handleRouteError(error, 'Order track error', 'Failed to track order');
  }
}
