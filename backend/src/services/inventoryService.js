import { Product } from '../models/Product.js';
import { StockHistory } from '../models/StockHistory.js';
import { AppError } from '../utils/errors.js';

/**
 * Atomically deducts inventory for every item in an order.
 * If any item lacks sufficient stock due to a concurrent purchase, all previously
 * deducted items in this batch are rolled back before throwing an error.
 */
export async function reserveOrderStock(items, orderNumber, userId = null) {
  const deducted = [];

  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          stock: { $gte: item.quantity },
          isPublished: true,
          isArchived: false,
        },
        {
          $inc: { stock: -item.quantity, soldCount: item.quantity },
        },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient stock for "${item.name}". Please review your cart.`,
          409
        );
      }

      deducted.push({
        productId: item.product,
        quantity: item.quantity,
        previousStock: updated.stock + item.quantity,
        newStock: updated.stock,
      });
    }

    await StockHistory.insertMany(
      deducted.map((entry) => ({
        product: entry.productId,
        previousStock: entry.previousStock,
        change: -entry.quantity,
        newStock: entry.newStock,
        reason: 'order_placed',
        referenceId: orderNumber,
        note: `Stock reserved for COD order ${orderNumber}`,
        performedBy: userId,
      }))
    );
  } catch (err) {
    for (const entry of deducted) {
      await Product.updateOne(
        { _id: entry.productId },
        { $inc: { stock: entry.quantity, soldCount: -entry.quantity } }
      );
    }
    throw err;
  }
}

export async function restockOrderItems(items, orderNumber, reason, userId = null) {
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;

    const previousStock = product.stock;
    product.stock += item.quantity;
    product.soldCount = Math.max(0, product.soldCount - item.quantity);
    await product.save();

    await StockHistory.create({
      product: product._id,
      previousStock,
      change: item.quantity,
      newStock: product.stock,
      reason,
      referenceId: orderNumber,
      note: `Restocked from order ${orderNumber}`,
      performedBy: userId,
    });
  }
}
