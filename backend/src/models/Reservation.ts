import { Schema, model } from 'mongoose';

const schema = new Schema({
  restaurantId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  tableId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  guestName: { type: String, required: true },
  partySize: { type: Number, required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  status: { type: String, enum: ['booked', 'seated', 'completed', 'cancelled'], default: 'booked', required: true },
}, { timestamps: true });
schema.index({ restaurantId: 1, tableId: 1, status: 1, startsAt: 1 });
schema.index({ restaurantId: 1, status: 1, startsAt: 1 });

export default model('Reservation', schema);
