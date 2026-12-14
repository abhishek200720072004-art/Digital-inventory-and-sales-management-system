import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    productName: { type: String, required: true },
    movementType: { type: String, enum: ['Sale', 'Purchase', 'Adjustment'], required: true },
    reference: { type: String, required: true },
    quantityChange: { type: Number, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export const StockMovement = mongoose.model('StockMovement', stockMovementSchema);
