import { Schema, model } from 'mongoose';
const schema = new Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, immutable: true },
    type: { type: String, enum: ['cafe', 'restaurant', 'fast-food'], required: true },
    isActive: { type: Boolean, default: true },
    ai: {
        balance: { type: Number, min: 0, default: 0 },
        menuEnabled: { type: Boolean, default: false },
        analyticsEnabled: { type: Boolean, default: false },
    },
    theme: {
        template: { type: String, enum: ['cafe-minimal', 'restaurant-classic'], default: 'cafe-minimal' },
        title: { type: String, default: '', maxlength: 100 },
        subtitle: { type: String, default: '', maxlength: 180 },
        backgroundColor: { type: String, default: '#f6f3eb' },
        accentColor: { type: String, default: '#24483a' },
        showImages: { type: Boolean, default: true },
        primaryColor: { type: String, default: '#79543c' },
    },
}, { timestamps: true });
export default model('Restaurant', schema);
