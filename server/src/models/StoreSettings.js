import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    singletonKey: { type: Number, default: 1, unique: true },
    shopName: { type: String, default: 'Sharma Supermart', required: true },
    branchName: { type: String, default: 'Pune Main Branch' },
    shopAddress: { type: String, default: 'Shop 12, MG Road, Camp, Pune 411001' },
    shopPhone: { type: String, default: '+91 98230 45120' },
    nearExpiryDays: { type: Number, default: 15, min: 0 },
    defaultTaxPercent: { type: Number, default: 5, min: 0 },
    currencySymbol: { type: String, default: '₹' },
  },
  { timestamps: true },
);

export const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
