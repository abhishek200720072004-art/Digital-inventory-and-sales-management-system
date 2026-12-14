import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true, trim: true },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    productName: { type: String, required: true, trim: true, index: true },
    price: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    stockQty: { type: Number, default: 0, min: 0, required: true },
    minStockLevel: { type: Number, default: 10, min: 0, required: true },
    reorderQty: { type: Number, default: 25, min: 0, required: true },
    expiryDate: { type: String, default: null, index: true },
  },
  { timestamps: true },
);

export const Product = mongoose.model('Product', productSchema);
