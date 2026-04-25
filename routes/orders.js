// ============================================
// routes/orders.js
// ============================================
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);

// ===================================================
// @route   POST /api/orders/place
// @desc    Place a new order from cart
// @access  Private
// ===================================================
router.post('/place', async (req, res, next) => {
  try {
    const { addressId, paymentMethod = 'COD' } = req.body;

    if (!addressId) {
      return res.status(400).json({ success: false, message: 'Please select a delivery address' });
    }

    // Get user's cart
    const cart = await Cart.findOne({ user: req.user.id })
      .populate('items.product', 'name images price stock isActive weight');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    // Get delivery address from user profile
    const { User } = require('../models/User');
    const user = await require('../models/User').findById(req.user.id);
    const address = user.addresses.id(addressId);
    if (!address) {
      return res.status(400).json({ success: false, message: 'Invalid delivery address' });
    }

    // Validate stock for all items
    for (const item of cart.items) {
      if (!item.product || !item.product.isActive) {
        return res.status(400).json({ success: false, message: `${item.product?.name || 'A product'} is no longer available` });
      }
      if (item.product.stock < item.qty) {
        return res.status(400).json({ success: false, message: `Only ${item.product.stock} units of ${item.product.name} available` });
      }
    }

    // Calculate prices
    const itemsPrice = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const deliveryPrice = itemsPrice >= 499 ? 0 : 40;   // Free delivery above ₹499
    const promoDiscount = cart.promoDiscount || 0;
    const totalPrice = itemsPrice + deliveryPrice - promoDiscount;

    // Build order items
    const orderItems = cart.items.map(item => ({
      product: item.product._id,
      name:    item.product.name,
      image:   item.product.images?.[0] || '',
      price:   item.price,
      qty:     item.qty,
      weight:  item.product.weight
    }));

    // Create order
    const order = await Order.create({
      user: req.user.id,
      orderItems,
      deliveryAddress: {
        fullName: address.fullName,
        phone:    address.phone,
        line1:    address.line1,
        line2:    address.line2,
        city:     address.city,
        state:    address.state,
        pincode:  address.pincode
      },
      itemsPrice,
      deliveryPrice,
      discount: promoDiscount,
      totalPrice,
      paymentMethod,
      promoCode:    cart.promoCode,
      promoDiscount,
      estimatedDelivery: new Date(Date.now() + 20 * 60 * 1000)  // 20 mins from now
    });

    // Decrease stock
    for (const item of cart.items) {
      await Product.findByIdAndUpdate(item.product._id, { $inc: { stock: -item.qty } });
    }

    // Clear cart
    cart.items = [];
    cart.promoCode = null;
    cart.promoDiscount = 0;
    await cart.save();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully! Estimated delivery: 10-20 minutes 🚀',
      order,
      orderId: `MB-${order._id.toString().slice(-6).toUpperCase()}`
    });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   GET /api/orders/my-orders
// @desc    Get logged-in user's orders
// @access  Private
// ===================================================
router.get('/my-orders', async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .populate('orderItems.product', 'name images');

    res.json({ success: true, total: orders.length, orders });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   GET /api/orders/:id
// @desc    Get single order by ID
// @access  Private
// ===================================================
router.get('/:id', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('orderItems.product', 'name images');

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    // User can only see their own orders (admin can see all)
    if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// @route   PUT /api/orders/:id/cancel
// @desc    Cancel order (only if status is 'placed' or 'confirmed')
// @access  Private
// ===================================================
router.put('/:id/cancel', async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (!['placed', 'confirmed'].includes(order.status)) {
      return res.status(400).json({ success: false, message: 'Order cannot be cancelled at this stage' });
    }

    order.status = 'cancelled';
    order.cancelledAt = new Date();
    order.cancelReason = req.body.reason || 'Cancelled by user';
    await order.save();

    // Restore stock
    for (const item of order.orderItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty } });
    }

    res.json({ success: true, message: 'Order cancelled successfully', order });
  } catch (err) {
    next(err);
  }
});

// ===================================================
// ADMIN ROUTES
// ===================================================

// @route   GET /api/orders/admin/all
// @desc    Get all orders (Admin)
router.get('/admin/all', adminOnly, async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Order.countDocuments(query);

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('user', 'name phone email');

    res.json({ success: true, total, page: parseInt(page), orders });
  } catch (err) {
    next(err);
  }
});

// @route   PUT /api/orders/admin/:id/status
// @desc    Update order status (Admin)
router.put('/admin/:id/status', adminOnly, async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const validStatuses = ['placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    order.status = status;
    if (status === 'delivered') {
      order.deliveredAt = new Date();
      order.paymentStatus = 'paid';
    }
    if (note) order.statusHistory[order.statusHistory.length - 1].note = note;
    await order.save();

    res.json({ success: true, message: `Order status updated to ${status}`, order });
  } catch (err) {
    next(err);
  }
});

// @route   GET /api/orders/admin/stats
// @desc    Dashboard stats for admin
router.get('/admin/stats', adminOnly, async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalOrders, todayOrders, totalRevenue, pendingOrders] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: today } }),
      Order.aggregate([
        { $match: { status: 'delivered' } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } }
      ]),
      Order.countDocuments({ status: { $in: ['placed', 'confirmed', 'preparing'] } })
    ]);

    res.json({
      success: true,
      stats: {
        totalOrders,
        todayOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        pendingOrders
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
