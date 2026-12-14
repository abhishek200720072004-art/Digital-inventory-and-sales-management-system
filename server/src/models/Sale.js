import mongoose from 'mongoose';

const saleItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    costPriceSnapshot: { type: Number, default: 0, min: 0 },
  },
  { _id: true },
);

const saleSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    staffName: { type: String, required: true },
    billNumber: { type: String, required: true, unique: true },
    saleDate: { type: Date, default: Date.now, index: true },
    customerName: { type: String, default: 'Walk-in Customer' },
    customerPhone: { type: String, default: undefined },
    paymentStatus: { type: String, enum: ['Paid', 'Pending', 'Partial'], default: 'Paid' },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    items: { type: [saleItemSchema], required: true },
  },
  { timestamps: true },
);

export const Sale = mongoose.model('Sale', saleSchema);
