import { z } from 'zod';
const id = z.string().regex(/^[a-f\d]{24}$/i).transform(value=>value.toLowerCase());
export const cartInput = z.object({ items:z.array(z.object({productId:id,variantId:id.nullable().default(null),
  quantity:z.number().int().min(1).max(99)}).strict()).max(50) }).strict();
export type CartLine = z.infer<typeof cartInput>['items'][number];
