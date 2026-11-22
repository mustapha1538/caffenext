import { z } from 'zod';
import { Order } from '../models/order.js';

// Customers order as guests, so a "client" is everyone who ordered with the same phone number.
// Spent counts orders that were not cancelled; the order count includes every order.
const listInput = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  q: z.string().trim().max(100).default(''),
}).strict();
const limit = 25;
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function listCustomers(query: unknown) {
  const { page, q } = listInput.parse(query);
  const search = q ? new RegExp(escape(q), 'i') : null;
  const digits = q.replace(/\D/g, '');
  const [result] = await Order.aggregate<{ customers: CustomerRow[]; total: { count: number }[] }>([
    { $sort: { createdAt: -1, _id: -1 } },
    { $group: {
      _id: '$shippingAddress.phone',
      name: { $first: '$shippingAddress.name' },
      city: { $first: '$shippingAddress.city' },
      email: { $first: '$contactEmail' },
      orders: { $sum: 1 },
      spentCentimes: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 0, '$totalCentimes'] } },
      lastOrderAt: { $first: '$createdAt' },
      lastOrderId: { $first: '$_id' },
      lastStatus: { $first: '$status' },
    } },
    ...(search ? [{ $match: { $or: [{ name: search }, { city: search }, ...(digits.length >= 3 ? [{ _id: new RegExp(escape(digits.slice(-9))) }] : [])] } }] : []),
    { $sort: { lastOrderAt: -1, _id: 1 } },
    { $facet: { customers: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: 'count' }] } },
  ]);
  return {
    customers: (result?.customers ?? []).map(customer => ({
      phone: customer._id, name: customer.name, city: customer.city, email: customer.email || '',
      orders: customer.orders, spentCentimes: customer.spentCentimes,
      lastOrderAt: customer.lastOrderAt, lastOrderId: String(customer.lastOrderId), lastStatus: customer.lastStatus,
    })),
    total: result?.total[0]?.count ?? 0, page, limit,
  };
}
interface CustomerRow {
  _id: string; name: string; city: string; email: string; orders: number; spentCentimes: number;
  lastOrderAt: Date; lastOrderId: unknown; lastStatus: string;
}
