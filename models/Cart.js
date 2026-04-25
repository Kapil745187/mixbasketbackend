// ============================================
// models/Cart.js
// ============================================
const mongoose = require('mongoose');

const CartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  qty:     { type: Number, required: true, min: 1, default: 1 },
  price:   { type: Number, required: true }   // price at time of adding
});

const CartSchema = new mongoose.Schema({
  user:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [CartItemSchema],
  promoCode:    { type: String },
  promoDiscount: { type: Number, default: 0 }
}, { timestamps: true });

// ===== Virtual: total price =====
CartSchema.virtual('totalPrice').get(function () {
  return this.items.reduce((sum, item) => sum + item.price * item.qty, 0);
});

// ===== Virtual: total items =====
CartSchema.virtual('totalItems').get(function () {
  return this.items.reduce((sum, item) => sum + item.qty, 0);
});

CartSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Cart', CartSchema);
