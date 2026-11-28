import { Schema, model } from 'mongoose';
const schema = new Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, immutable: true },
    type: { type: String, enum: ['cafe', 'restaurant', 'fast-food'], required: true },
    isActive: { type: Boolean, default: true },
    theme: {
        template: { type: String, enum: ['cafe-minimal', 'restaurant-classic'], default: 'cafe-minimal' },
        primaryColor: { type: String, default: '#79543c' },
    },
}, { timestamps: true });
export default model('Restaurant', schema);
