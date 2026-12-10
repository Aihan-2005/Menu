import { Schema, model } from 'mongoose';
export const categories = ['drinks', 'cakes', 'tea', 'food', 'desserts'] as const;
const schema = new Schema({
    restaurantId: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true, immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 500 },
    category: { type: String, enum: categories, required: true },
    price: { type: Number, required: true, min: 0, max: 1000000000, validate: Number.isSafeInteger },
    uploadedImage: { type: Buffer, select: false },
    hasUploadedImage: { type: Boolean, default: false },
    imageUrl: { type: String, default: '' },
    isAvailable: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
}, { timestamps: true });
schema.index({ restaurantId: 1, isArchived: 1, category: 1 });
export default model('Product', schema);
