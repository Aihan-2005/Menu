import { Schema, model } from 'mongoose';

const schema = new Schema({
  restaurantId: { type: Schema.Types.ObjectId, required: true, immutable: true },
  operation: { type: String, required: true, unique: true, immutable: true },
  kind: { type: String, enum: ['topup', 'menu', 'analytics', 'refund'], required: true, immutable: true },
  delta: { type: Number, required: true, immutable: true },
  actorId: { type: String, immutable: true },
}, { timestamps: true });
schema.index({ restaurantId: 1, createdAt: -1 });

export default model('AICreditEntry', schema);
