import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    productName: { type: String, required: true },
    alertType: {
      type: String,
      enum: ['Out of Stock', 'Low Stock', 'Near Expiry', 'Expired'],
      required: true,
    },
    severity: { type: String, enum: ['danger', 'warning'], required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false, index: true },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const Notification = mongoose.model('Notification', notificationSchema);
