import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    supplierName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    email: { type: String, default: undefined, trim: true },
  },
  { timestamps: true },
);

export const Supplier = mongoose.model('Supplier', supplierSchema);
