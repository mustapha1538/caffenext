import mongoose, { type ClientSession } from 'mongoose';
import { Order, type OrderDocument } from '../models/order.js';
import { Product } from '../models/product.js';
import { orderDetails } from './orders.js';
import { orderDeleteInput, orderId, orderUpdateInput } from '../validators/checkout.js';
import { HttpError } from '../utils/http-error.js';

// The administrator may move an order to any status, forwards or back.
// Stock follows one rule: a cancelled order gives its items back to stock,
// and leaving "cancelled" takes them out again (refused if stock is too low).
// Orders whose items are still reserved from stock and have not left the shop.
const holdsStock = new Set(['pending', 'confirmed', 'processing', 'postponed']);
const transactionOptions = { readConcern: { level: 'snapshot' as const }, writeConcern: { w: 'majority' as const }, readPreference: 'primary' as const };

async function restock(order: OrderDocument, session: ClientSession, strict: boolean) {
  for (const item of order.items) {
    const update = item.variantId
      ? await Product.updateOne({ _id: item.productId, variants: { $elemMatch: { _id: item.variantId, stockQuantity: { $lte: Number.MAX_SAFE_INTEGER - item.quantity } } } }, { $inc: { 'variants.$.stockQuantity': item.quantity, __v: 1 } }, { session })
      : await Product.updateOne({ _id: item.productId, 'variants.0': { $exists: false }, stockQuantity: { $lte: Number.MAX_SAFE_INTEGER - item.quantity } }, { $inc: { stockQuantity: item.quantity, __v: 1 } }, { session });
    if (strict && update.modifiedCount !== 1) throw new HttpError(409, 'Le stock n’a pas pu être rétabli. Vérifiez que le produit et la variante existent toujours.');
  }
}

async function reserveAgain(order: OrderDocument, session: ClientSession) {
  for (const item of order.items) {
    const update = item.variantId
      ? await Product.updateOne({ _id: item.productId, variants: { $elemMatch: { _id: item.variantId, stockQuantity: { $gte: item.quantity } } } }, { $inc: { 'variants.$.stockQuantity': -item.quantity, __v: 1 } }, { session })
      : await Product.updateOne({ _id: item.productId, 'variants.0': { $exists: false }, stockQuantity: { $gte: item.quantity } }, { $inc: { stockQuantity: -item.quantity, __v: 1 } }, { session });
    if (update.modifiedCount !== 1) throw new HttpError(409, `Stock insuffisant pour réactiver la commande : « ${item.name}${item.variantName ? ' · ' + item.variantName : ''} ». Ajoutez du stock puis réessayez.`);
  }
}

export async function adminOrder(id: string) {
  const order = await Order.findById(orderId.parse(id));
  if (!order) throw new HttpError(404, 'Commande introuvable.');
  return orderDetails(order);
}

export async function updateAdminOrder(id: string, body: unknown, adminId: string) {
  const input = orderUpdateInput.parse(body); orderId.parse(id);
  return mongoose.connection.transaction(async session => {
    const order = await Order.findById(id).session(session);
    if (!order) throw new HttpError(404, 'Commande introuvable.');
    if ((order.__v ?? 0) !== input.expectedVersion) throw new HttpError(409, 'Cette commande a été modifiée. Rechargez-la avant de la mettre à jour.');
    if (input.markCashCollected) {
      if (order.status !== 'delivered') throw new HttpError(409, 'Le paiement ne peut être enregistré qu’après la livraison.');
      if (order.paymentStatus === 'paid') return orderDetails(order);
      order.paymentStatus = 'paid';
    } else if (input.status) {
      if (input.status === order.status) return orderDetails(order);
      if (input.status === 'cancelled') {
        if (order.paymentStatus === 'paid') throw new HttpError(409, 'Cette commande est déjà payée : elle ne peut pas être annulée.');
        if (!order.stockRestored) await restock(order, session, true);
        order.stockRestored = true;
      } else if (order.status === 'cancelled') {
        // Leaving "cancelled": take the items out of stock again, or refuse if there is not enough.
        if (order.stockRestored) await reserveAgain(order, session);
        order.stockRestored = false;
      }
      order.status = input.status;
    }
    order.history.push({ status: order.status, paymentStatus: order.paymentStatus, changedBy: new mongoose.Types.ObjectId(adminId), at: new Date(), note: input.note });
    await order.save({ session });
    return orderDetails(order);
  }, transactionOptions);
}

// Permanent deletion. Items still held for an open order go back into stock;
// delivered, shipped and cancelled orders leave stock unchanged.
export async function deleteAdminOrder(id: string, body: unknown) {
  const input = orderDeleteInput.parse(body); orderId.parse(id);
  return mongoose.connection.transaction(async session => {
    const order = await Order.findById(id).session(session);
    if (!order) throw new HttpError(404, 'Commande introuvable.');
    if ((order.__v ?? 0) !== input.expectedVersion) throw new HttpError(409, 'Cette commande a été modifiée. Rechargez-la avant de la supprimer.');
    const restocked = holdsStock.has(order.status) && !order.stockRestored;
    if (restocked) await restock(order, session, false);
    await Order.deleteOne({ _id: order._id }, { session });
    return { deleted: true, orderNumber: order.orderNumber, restocked };
  }, transactionOptions);
}
