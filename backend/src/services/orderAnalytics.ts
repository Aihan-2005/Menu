import type { Types } from 'mongoose';
import Order, { type OrderStatus } from '../models/Order';

const dayMs = 86_400_000;
const timezone = 'Asia/Tehran';
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' });
const offsetFormat = new Intl.DateTimeFormat('en', { timeZone: timezone, timeZoneName: 'longOffset' });

export type ReportDays = 7 | 30;
interface ReportDay { date: string; count: number; total: number }
interface RankedProduct { id: string; name: string; quantity: number; total: number }

export async function orderAnalytics(restaurantId: Types.ObjectId, days: ReportDays, now = new Date()) {
  const offset = offsetFormat.formatToParts(now).find(part => part.type === 'timeZoneName')!.value.slice(3);
  const today = Date.parse(`${dayFormat.format(now)}T00:00:00${offset}`);
  const start = new Date(today - (days - 1) * dayMs);
  const earlierStart = new Date(start.getTime() - days * dayMs);
  const earlierEnd = new Date(now.getTime() - days * dayMs);
  const currentPeriod = { $match: { createdAt: { $gte: start } } };
  const [result] = await Order.aggregate<{
    daily: ReportDay[];
    statuses: { _id: OrderStatus; count: number; total: number }[];
    hourly: { _id: number; count: number }[];
    channels: { _id: 'table' | 'counter'; count: number; total: number }[];
    previous: { count: number; total: number }[];
    units: { count: number }[];
    products: RankedProduct[];
  }>([
    { $match: { restaurantId, createdAt: { $gte: earlierStart, $lte: now } } },
    { $facet: {
      daily: [currentPeriod,
        { $group: {
          _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone } },
          count: { $sum: 1 },
          total: { $sum: '$totalAmount' },
        } },
        { $project: { _id: 0, date: '$_id', count: 1, total: 1 } },
      ],
      statuses: [currentPeriod,
        { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      ],
      previous: [
        { $match: { createdAt: { $lte: earlierEnd } } },
        { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      ],
      hourly: [currentPeriod,
        { $group: { _id: { $hour: { date: '$createdAt', timezone } }, count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
      ],
      channels: [currentPeriod,
        { $group: { _id: { $cond: [{ $ifNull: ['$tableId', false] }, 'table', 'counter'] }, count: { $sum: 1 }, total: { $sum: '$totalAmount' } } },
      ],
      units: [currentPeriod,
        { $unwind: '$items' },
        { $group: { _id: null, count: { $sum: '$items.quantity' } } },
      ],
      products: [currentPeriod,
        { $sort: { createdAt: -1, _id: -1 } },
        { $unwind: '$items' },
        { $group: {
          _id: '$items.productId',
          name: { $first: '$items.productName' },
          quantity: { $sum: '$items.quantity' },
          total: { $sum: '$items.subtotal' },
        } },
        { $sort: { quantity: -1, total: -1, _id: 1 } },
        { $limit: 5 },
        { $project: { _id: 0, id: { $toString: '$_id' }, name: 1, quantity: 1, total: 1 } },
      ],
    } },
  ]).option({ maxTimeMS: 8000 });

  const byDay = new Map((result?.daily ?? []).map(day => [day.date, day]));
  const daily = Array.from({ length: days }, (_, index) => {
    const date = dayFormat.format(new Date(start.getTime() + index * dayMs));
    return byDay.get(date) ?? { date, count: 0, total: 0 };
  });
  const statuses: Record<OrderStatus, number> = { pending: 0, preparing: 0, served: 0, closed: 0 };
  for (const status of result?.statuses ?? []) statuses[status._id] = status.count;
  const orderCount = daily.reduce((sum, day) => sum + day.count, 0);
  const totalAmount = daily.reduce((sum, day) => sum + day.total, 0);
  const channels = { table: { count: 0, total: 0 }, counter: { count: 0, total: 0 } };
  for (const row of result?.channels ?? []) channels[row._id] = { count: row.count, total: row.total };
  const previous = result?.previous[0];
  const busiest = result?.hourly[0];
  return {
    days, timezone, asOf: now.toISOString(), daily, statuses, orderCount, totalAmount,
    averageAmount: orderCount ? Math.round(totalAmount / orderCount) : 0,
    products: result?.products ?? [],
    units: result?.units[0]?.count ?? 0,
    closedAmount: result?.statuses.find(row => row._id === 'closed')?.total ?? 0,
    peakHour: busiest ? { hour: busiest._id, count: busiest.count } : null,
    hourly: (result?.hourly ?? []).map(row => ({ hour: row._id, count: row.count })),
    previous: { count: previous?.count ?? 0, total: previous?.total ?? 0 },
    channels,
  };
}

export type OrderAnalytics = Awaited<ReturnType<typeof orderAnalytics>>;
