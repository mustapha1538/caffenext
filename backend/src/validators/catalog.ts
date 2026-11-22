import { z } from 'zod';
export const catalogQuery = z.object({
  q: z.string().trim().max(100).optional(),
  group: z.enum(['accessories', 'capsules', 'coffee', 'machines', 'care']).optional(),
  sort: z.enum(['newest', 'name-asc', 'price-asc', 'price-desc']).default('newest'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(12),
  featured: z.enum(['true']).optional(),
}).strict();
export const catalogGroups = {
  accessories: ['accessory', 'cleaning', 'spare-part'], capsules: ['capsule', 'pod'], coffee: ['beans', 'ground-coffee'],
  machines: ['machine', 'grinder'], care: ['cleaning', 'spare-part'],
} as const;
