import mongoose from 'mongoose';

const productBatchSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    purchaseItemId: { type: String, default: null },
    initialQty: { type: Number, required: true, min: 1 },
    remainingQty: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    expiryDate: { type: String, default: null, index: true },
    receivedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const ProductBatch = mongoose.model('ProductBatch', productBatchSchema);
