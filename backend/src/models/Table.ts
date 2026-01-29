import mongoose, { Document, Schema } from 'mongoose';

export interface ITable extends Document {
  tableNumber: number;
  qrCode: string;
  isActive: boolean;
  capacity: number;
  createdAt: Date;
  updatedAt: Date;
}

const TableSchema = new Schema<ITable>({
  tableNumber: {
    type: Number,
    required: true,
    unique: true,
    min: 1
  },
  qrCode: {
    type: String,
    required: true,
    unique: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  capacity: {
    type: Number,
    required: true,
    min: 1,
    max: 20
  }
}, {
  timestamps: true
});

export default mongoose.model<ITable>('Table', TableSchema);

