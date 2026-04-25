// ============================================
// models/Order.js
// ============================================
const mongoose = require('mongoose');

const OrderItemSchema = new mongoose.Schema({
  product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name:     { type: String, required: true },
  image:    { type: String },
  price:    { type: Number, required: true },
  qty:      { type: Number, required: true, min: 1 },
  weight:   { type: String }
});

const OrderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderItems: [OrderItemSchema],

  // Delivery address (snapshot at time of order)
  deliveryAddress: {
    fullName: { type: String, required: true },
    phone:    { type: String, required: true },
    line1:    { type: String, required: true },
    line2:    { type: String },
    city:     { type: String, required: true },
    state:    { type: String, required: true },
    pincode:  { type: String, required: true }
  },

  // Pricing breakdown
  itemsPrice:    { type: Number, required: true },    // sum of items
  deliveryPrice: { type: Number, required: true, default: 0 },
  discount:      { type: Number, default: 0 },
  totalPrice:    { type: Number, required: true },

  // Payment
  paymentMethod: {
    type: String,
    enum: ['COD', 'UPI', 'Card', 'Wallet'],
    default: 'COD'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentId: { type: String },   // Razorpay/UPI transaction ID

  // Promo code
  promoCode:    { type: String },
  promoDiscount: { type: Number, default: 0 },

  // Order status
  status: {
    type: String,
    enum: ['placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed'
  },

  // Timestamps for each status
  statusHistory: [{
    status:    { type: String },
    updatedAt: { type: Date, default: Date.now },
    note:      { type: String }
  }],

  estimatedDelivery: { type: Date },
  deliveredAt:       { type: Date },
  cancelledAt:       { type: Date },
  cancelReason:      { type: String }

}, { timestamps: true });

// ===== Auto-add to statusHistory on status change =====
OrderSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    this.statusHistory.push({ status: this.status });
  }
  next();
});

// ===== Virtual: Order ID for display =====
OrderSchema.virtual('orderId').get(function () {
  return `MB-${this._id.toString().slice(-6).toUpperCase()}`;
});

module.exports = mongoose.model('Order', OrderSchema);
