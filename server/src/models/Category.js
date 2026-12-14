import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

export const Category = mongoose.model('Category', categorySchema);
