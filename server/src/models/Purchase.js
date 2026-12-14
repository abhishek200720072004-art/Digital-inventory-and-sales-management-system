import mongoose from 'mongoose';

const purchaseItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    costPrice: { type: Number, required: true, min: 0 },
    expiryDate: { type: String, default: null },
  },
  { _id: true },
);

const purchaseSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
      index: true,
    },
    supplierName: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    purchaseDate: { type: String, required: true, index: true },
    totalCost: { type: Number, required: true, min: 0 },
    items: { type: [purchaseItemSchema], required: true },
  },
  { timestamps: true },
);

export const Purchase = mongoose.model('Purchase', purchaseSchema);
