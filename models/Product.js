// ============================================
// models/Product.js
// ============================================
const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:    { type: String, required: true },
  rating:  { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now }
});

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [100, 'Product name too long']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description too long']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['fruits', 'vegetables', 'dairy', 'snacks', 'drinks', 'bakery',
           'spices', 'essentials', 'grains', 'frozen', 'eggs', 'baby', 'fastfood']
  },
  price:    { type: Number, required: [true, 'Price is required'], min: 0 },
  oldPrice: { type: Number, min: 0 },        // MRP / original price
  weight:   { type: String, default: '' },    // e.g. "1 kg", "500 ml"
  stock:    { type: Number, required: true, default: 100, min: 0 },
  images:   [{ type: String }],              // Array of image URLs
  badge:    { type: String, enum: ['fresh', 'hot', 'new', ''], default: '' },
  isActive: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },
  reviews:  [ReviewSchema],
  numReviews: { type: Number, default: 0 },
  rating:   { type: Number, default: 0 },
  deliveryTime: { type: String, default: '10-20 min' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// ===== Auto-calculate average rating =====
ProductSchema.methods.calculateRating = function () {
  if (this.reviews.length === 0) {
    this.rating = 0;
    this.numReviews = 0;
  } else {
    const total = this.reviews.reduce((acc, r) => acc + r.rating, 0);
    this.rating = Math.round((total / this.reviews.length) * 10) / 10;
    this.numReviews = this.reviews.length;
  }
};

// ===== Index for fast search =====
ProductSchema.index({ name: 'text', description: 'text', category: 1 });

module.exports = mongoose.model('Product', ProductSchema);
