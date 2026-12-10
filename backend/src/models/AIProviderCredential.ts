import { Schema, model } from 'mongoose';

const schema = new Schema({
    restaurantId: { type: Schema.Types.ObjectId, required: true, immutable: true, unique: true },
    sealedKey: { type: String, required: true, select: false },
    updatedBy: { type: Schema.Types.ObjectId, required: true },
}, { timestamps: true });

export default model('AIProviderCredential', schema);
