import { Schema, model } from 'mongoose';
export const orderStatuses = ['pending', 'preparing', 'served', 'closed'] as const;
export type OrderStatus = typeof orderStatuses[number];
const itemSchema = new Schema({
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 20 },
    price: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
}, { _id: false });
const schema = new Schema({
    restaurantId: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, immutable: true },
    tableId: { type: Schema.Types.ObjectId, ref: 'Table', required: true, immutable: true },
    reservationId: { type: Schema.Types.ObjectId, ref: 'Reservation', immutable: true },
    tableNumber: { type: Number, required: true },
    sessionHash: { type: String, required: true, select: false, immutable: true },
    requestKey: { type: String, required: true, select: false, immutable: true },
    requestHash: { type: String, required: true, select: false, immutable: true },
    items: { type: [itemSchema], required: true, validate: (v: unknown[]) => v.length > 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: orderStatuses, default: 'pending' },
    notes: { type: String, maxlength: 500, default: '' },
}, { timestamps: true });
schema.index({ restaurantId: 1, reservationId: 1, createdAt: -1 });
schema.index({ restaurantId: 1, createdAt: -1 });
schema.index({ restaurantId: 1, status: 1, createdAt: -1 });
schema.index({ restaurantId: 1, tableId: 1, sessionHash: 1, requestKey: 1 }, { unique: true });
export default model('Order', schema);
