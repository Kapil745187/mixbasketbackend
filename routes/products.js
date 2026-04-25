// ============================================
// routes/products.js
// ============================================
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

// ===================================================
// @route   GET /api/products
// @desc    Get all products (with filter, search, pagination)
// @access  Public
// Query params: ?category=fruits&search=apple&page=1&limit=12&sort=price_asc
// ===================================================
router.get('/', async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 20, sort, featured } = req.query;

    const query = { isActive: true };

    if (category && category !== 'all') query.category = category;
    if (featured === 'true') query.isFeatured = true;

    // Text search
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Sorting
    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc')  sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    if (sort === 'rating')     sortObj = { rating: -1 };
    if (sort === 'popular')    sortObj = { numReviews: -1 };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Product.countDocuments(query);

    const products = await Product.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .select('-reviews');   // Don't return reviews in list (saves bandwidth)

    res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      products
    });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   GET /api/products/:id
// @desc    Get single product with reviews
// @access  Public
// ===================================================
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('reviews.user', 'name avatar');

    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/products
// @desc    Create new product (Admin only)
// @access  Private/Admin
// ===================================================
router.post('/', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   PUT /api/products/:id
// @desc    Update product (Admin only)
// @access  Private/Admin
// ===================================================
router.put('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   DELETE /api/products/:id
// @desc    Soft delete product (Admin only)
// @access  Private/Admin
// ===================================================
router.delete('/:id', protect, adminOnly, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, message: 'Product removed' });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/products/:id/review
// @desc    Add review to a product
// @access  Private
// ===================================================
router.post('/:id/review', protect, async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || !comment) {
      return res.status(400).json({ success: false, message: 'Rating and comment are required' });
    }

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    // Check if already reviewed
    const alreadyReviewed = product.reviews.find(r => r.user.toString() === req.user.id.toString());
    if (alreadyReviewed) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this product' });
    }

    product.reviews.push({ user: req.user.id, name: req.user.name, rating: Number(rating), comment });
    product.calculateRating();
    await product.save();

    res.status(201).json({ success: true, message: 'Review added', rating: product.rating, numReviews: product.numReviews });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   GET /api/products/admin/all
// @desc    Get ALL products including inactive (Admin)
// @access  Private/Admin
// ===================================================
router.get('/admin/all', protect, adminOnly, async (req, res, next) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    res.json({ success: true, total: products.length, products });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
