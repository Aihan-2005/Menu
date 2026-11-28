import { Schema, model } from 'mongoose';
export const roles = ['super_admin', 'owner', 'manager', 'waiter'] as const;
export type Role = typeof roles[number];
const schema = new Schema({
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false }, // bcrypt hash only
    role: { type: String, enum: roles, required: true },
    restaurantId: { type: Schema.Types.ObjectId, ref: 'Restaurant', default: null, immutable: true },
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
schema.index({ restaurantId: 1, role: 1 });
schema.pre('validate', function (next) {
    if ((this.role === 'super_admin') !== (this.restaurantId == null))
        this.invalidate('restaurantId', 'Invalid role/tenant combination');
    next();
});
export default model('User', schema);
