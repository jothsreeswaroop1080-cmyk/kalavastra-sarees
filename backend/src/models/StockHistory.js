import mongoose from 'mongoose';

const stockHistorySchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    previousStock: { type: Number, required: true },
    change: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: {
      type: String,
      enum: [
        'initial',
        'manual_adjustment',
        'order_placed',
        'order_cancelled',
        'return_restocked',
        'uploader_submission',
      ],
      required: true,
    },
    referenceId: { type: String, default: '' },
    note: { type: String, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

stockHistorySchema.index({ createdAt: -1 });

export const StockHistory = mongoose.model('StockHistory', stockHistorySchema);
