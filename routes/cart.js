// ============================================
// routes/cart.js
// ============================================
const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

// All cart routes are private
router.use(protect);

// ===================================================
// @route   GET /api/cart
// @desc    Get user's cart
// @access  Private
// ===================================================
router.get('/', async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.product', 'name images price stock isActive weight');

    if (!cart) {
      return res.json({ success: true, cart: { items: [], totalPrice: 0, totalItems: 0 } });
    }

    // Remove items where product is now inactive or out of stock
    const validItems = cart.items.filter(item =>
      item.product && item.product.isActive && item.product.stock > 0
    );
    if (validItems.length !== cart.items.length) {
      cart.items = validItems;
      await cart.save();
    }

    res.json({ success: true, cart });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/cart/add
// @desc    Add item to cart (or increase qty)
// @access  Private
// Body: { productId, qty }
// ===================================================
router.post('/add', async (req, res, next) => {
  try {
    const { productId, qty = 1 } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, message: 'productId is required' });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable' });
    }
    if (product.stock < qty) {
      return res.status(400).json({ success: false, message: `Only ${product.stock} units available` });
    }

    let cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      // Create new cart
      cart = await Cart.create({
        user: req.user.id,
        items: [{ product: productId, qty, price: product.price }]
      });
    } else {
      const existingItem = cart.items.find(i => i.product.toString() === productId);
      if (existingItem) {
        existingItem.qty += qty;
        existingItem.price = product.price; // update to latest price
      } else {
        cart.items.push({ product: productId, qty, price: product.price });
      }
      await cart.save();
    }

    await cart.populate('items.product', 'name images price stock weight');
    res.json({ success: true, message: `${product.name} added to cart`, cart });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   PUT /api/cart/update
// @desc    Update item quantity in cart
// @access  Private
// Body: { productId, qty }  — set qty to 0 to remove
// ===================================================
router.put('/update', async (req, res, next) => {
  try {
    const { productId, qty } = req.body;
    if (!productId || qty === undefined) {
      return res.status(400).json({ success: false, message: 'productId and qty are required' });
    }

    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    if (qty <= 0) {
      cart.items = cart.items.filter(i => i.product.toString() !== productId);
    } else {
      const item = cart.items.find(i => i.product.toString() === productId);
      if (!item) return res.status(404).json({ success: false, message: 'Item not in cart' });
      item.qty = qty;
    }

    await cart.save();
    await cart.populate('items.product', 'name images price stock weight');
    res.json({ success: true, cart });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   DELETE /api/cart/remove/:productId
// @desc    Remove item from cart
// @access  Private
// ===================================================
router.delete('/remove/:productId', async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
    await cart.save();
    res.json({ success: true, message: 'Item removed', cart });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   DELETE /api/cart/clear
// @desc    Clear entire cart
// @access  Private
// ===================================================
router.delete('/clear', async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate(
      { user: req.user.id },
      { items: [], promoCode: null, promoDiscount: 0 }
    );
    res.json({ success: true, message: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   POST /api/cart/promo
// @desc    Apply promo code
// @access  Private
// ===================================================
router.post('/promo', async (req, res, next) => {
  try {
    const { code } = req.body;
    const cart = await Cart.findOne({ user: req.user.id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

    // Promo code logic — extend with DB table for real promo codes
    const promoCodes = {
      'FRESH50':    { discount: 50,  type: 'flat',    minOrder: 200 },
      'DRINK3':     { discount: 15,  type: 'percent', minOrder: 100 },
      'WEEKEND100': { discount: 100, type: 'flat',    minOrder: 599 },
      'KAPIL10':    { discount: 10,  type: 'percent', minOrder: 0   },
    };

    const promo = promoCodes[code?.toUpperCase()];
    if (!promo) {
      return res.status(400).json({ success: false, message: 'Invalid promo code' });
    }

    const total = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    if (total < promo.minOrder) {
      return res.status(400).json({
        success: false,
        message: `Minimum order ₹${promo.minOrder} required for this code`
      });
    }

    const discount = promo.type === 'flat'
      ? promo.discount
      : Math.round(total * promo.discount / 100);

    cart.promoCode = code.toUpperCase();
    cart.promoDiscount = discount;
    await cart.save();

    res.json({ success: true, message: `Promo applied! You saved ₹${discount}`, discount, cart });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
