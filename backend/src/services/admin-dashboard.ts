import { Order } from '../models/order.js';

// Read-only figures for the administrator dashboard.
// Revenue counts every order that was not cancelled, grouped by day in Moroccan time.
const timezone = 'Africa/Casablanca';
const revenueDays = 30;

function dayKey(date: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export async function adminDashboard(now = new Date()) {
  const since = new Date(now.getTime() - (revenueDays + 1) * 24 * 60 * 60 * 1000);
  const [pending, pendingCount, daily, bestSellers] = await Promise.all([
    Order.find({ status: 'pending' }).sort({ createdAt: 1, _id: 1 }).limit(20),
    Order.countDocuments({ status: 'pending' }),
    Order.aggregate<{ _id: string; totalCentimes: number; orders: number }>([
      { $match: { status: { $ne: 'cancelled' }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone } }, totalCentimes: { $sum: '$totalCentimes' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate<{ _id: { productId: unknown; variantId: unknown }; name: string; variantName: string | null; slug: string; image: { url: string; alt: string } | null; quantity: number; revenueCentimes: number }>([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      { $sort: { createdAt: -1 } },
      { $group: { _id: { productId: '$items.productId', variantId: '$items.variantId' }, name: { $first: '$items.name' }, variantName: { $first: '$items.variantName' }, slug: { $first: '$items.slug' }, image: { $first: '$items.image' }, quantity: { $sum: '$items.quantity' }, revenueCentimes: { $sum: '$items.lineTotalCentimes' } } },
      { $sort: { quantity: -1, revenueCentimes: -1 } },
      { $limit: 5 },
    ]),
  ]);
  const byDay = new Map(daily.map(day => [day._id, day]));
  const days = Array.from({ length: revenueDays }, (_, index) => {
    const date = dayKey(new Date(now.getTime() - (revenueDays - 1 - index) * 24 * 60 * 60 * 1000));
    const entry = byDay.get(date);
    return { date, totalCentimes: entry?.totalCentimes ?? 0, orders: entry?.orders ?? 0 };
  });
  return {
    pendingCount,
    pending: pending.map(order => ({
      id: order._id.toString(), orderNumber: order.orderNumber, createdAt: order.createdAt,
      customerName: order.shippingAddress.name, phone: order.shippingAddress.phone, city: order.shippingAddress.city,
      totalCentimes: order.totalCentimes, itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    })),
    revenue: {
      days,
      totalCentimes: days.reduce((sum, day) => sum + day.totalCentimes, 0),
      orders: days.reduce((sum, day) => sum + day.orders, 0),
    },
    bestSellers: bestSellers.map(item => ({
      productId: String(item._id.productId), variantId: item._id.variantId ? String(item._id.variantId) : null,
      name: item.name, variantName: item.variantName, slug: item.slug, image: item.image ?? null,
      quantity: item.quantity, revenueCentimes: item.revenueCentimes,
    })),
  };
}
