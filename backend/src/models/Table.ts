import { Schema, model } from 'mongoose';
const schema = new Schema({
    restaurantId: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, immutable: true },
    tableNumber: { type: Number, required: true, min: 1 },
    qrCode: { type: String, required: true, unique: true, immutable: true },
    isActive: { type: Boolean, default: true },
    capacity: { type: Number, required: true, min: 1, max: 20 },
    reservationId: { type: Schema.Types.ObjectId, ref: 'Reservation', default: null },
    sessionHash: { type: String, select: false, default: null },
    sessionExpiresAt: { type: Date, default: null },
    sessionRevision: { type: Number, default: 0, select: false },
}, { timestamps: true });
schema.index({ restaurantId: 1, tableNumber: 1 }, { unique: true });
export default model('Table', schema);
