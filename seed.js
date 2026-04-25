// ============================================
// seed.js — Run once to populate DB with products
// Usage: node seed.js
// ============================================
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('./models/Product');

const sampleProducts = [
  // FRUITS
  { name: 'Red Apples', description: 'Fresh and crunchy red apples, rich in vitamins.', category: 'fruits', price: 149, oldPrice: 199, weight: '1 kg', stock: 100, badge: 'fresh', isFeatured: true, images: ['https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400'] },
  { name: 'Alphonso Mangoes', description: 'Premium Alphonso mangoes from Ratnagiri, sweet & juicy.', category: 'fruits', price: 299, oldPrice: 399, weight: '1 kg', stock: 50, badge: 'hot', isFeatured: true, images: ['https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=400'] },
  { name: 'Bananas', description: 'Fresh yellow bananas, rich in potassium.', category: 'fruits', price: 49, oldPrice: 69, weight: 'Dozen', stock: 200, badge: 'fresh', images: ['https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=400'] },
  { name: 'Watermelon', description: 'Sweet and refreshing watermelon, perfect for summer.', category: 'fruits', price: 59, oldPrice: 80, weight: '1 kg', stock: 80, badge: 'fresh', images: ['https://images.unsplash.com/photo-1563114773-84221bd62daa?w=400'] },

  // VEGETABLES
  { name: 'Fresh Spinach', description: 'Farm-fresh spinach leaves, rich in iron and vitamins.', category: 'vegetables', price: 39, oldPrice: 55, weight: '500 g', stock: 150, badge: 'fresh', images: ['https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=400'] },
  { name: 'Tomatoes', description: 'Ripe red tomatoes, perfect for cooking and salads.', category: 'vegetables', price: 49, oldPrice: 65, weight: '1 kg', stock: 200, badge: '', images: ['https://images.unsplash.com/photo-1546470427-227c5b7b52dd?w=400'] },
  { name: 'Broccoli', description: 'Fresh broccoli florets, high in fibre and nutrients.', category: 'vegetables', price: 89, oldPrice: 119, weight: '500 g', stock: 60, badge: 'new', images: ['https://images.unsplash.com/photo-1584270354949-c26b0d5b4a0c?w=400'] },

  // DAIRY
  { name: 'Full Cream Milk', description: 'Fresh full cream milk, pasteurised and packed hygienically.', category: 'dairy', price: 64, oldPrice: 72, weight: '1 Litre', stock: 300, badge: 'fresh', isFeatured: true, images: ['https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400'] },
  { name: 'Amul Butter', description: 'Rich and creamy Amul butter, perfect for bread and cooking.', category: 'dairy', price: 56, oldPrice: 65, weight: '100 g', stock: 150, badge: '', images: ['https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400'] },
  { name: 'Greek Yogurt', description: 'Thick, creamy Greek yogurt packed with protein.', category: 'dairy', price: 119, oldPrice: 149, weight: '400 g', stock: 80, badge: 'new', images: ['https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400'] },
  { name: 'Paneer Fresh', description: 'Soft fresh paneer made daily from pure milk.', category: 'dairy', price: 89, oldPrice: 110, weight: '200 g', stock: 100, badge: 'fresh', images: ['https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400'] },

  // SNACKS
  { name: "Lay's Chips", description: 'Crispy and delicious Lay\'s potato chips in classic flavour.', category: 'snacks', price: 30, oldPrice: 40, weight: '73 g', stock: 500, badge: 'hot', images: ['https://images.unsplash.com/photo-1566478989037-eec170784d0b?w=400'] },
  { name: 'Biscuits Pack', description: 'Crunchy and delightful biscuits for tea time.', category: 'snacks', price: 45, oldPrice: 55, weight: '200 g', stock: 300, badge: '', images: ['https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=400'] },
  { name: 'Mixed Nuts', description: 'Premium assorted dry fruits — almonds, cashews, pistachios.', category: 'snacks', price: 199, oldPrice: 249, weight: '250 g', stock: 80, badge: 'new', images: ['https://images.unsplash.com/photo-1571727153934-b9e0059b7ab2?w=400'] },

  // COLD DRINKS
  { name: 'Coca-Cola 2L', description: 'The classic Coca-Cola, chilled and refreshing.', category: 'drinks', price: 89, oldPrice: 105, weight: '2 Litres', stock: 200, badge: 'hot', images: ['https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=400'] },
  { name: 'Minute Maid Orange', description: 'Fresh orange juice packed with Vitamin C.', category: 'drinks', price: 40, oldPrice: 50, weight: '400 ml', stock: 150, badge: '', images: ['https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400'] },

  // FAST FOOD
  { name: 'Veg Burger', description: 'Crispy patty with fresh veggies and our special secret sauce in a soft bun.', category: 'fastfood', price: 129, oldPrice: 159, weight: '1 pc', stock: 50, badge: 'hot', isFeatured: true, images: ['https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400'] },
  { name: 'Crispy Pizza', description: 'Thin crust pizza loaded with veggies and extra melted cheese.', category: 'fastfood', price: 249, oldPrice: 299, weight: '8 inch', stock: 40, badge: 'new', images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400'] },
  { name: 'Loaded Fries', description: 'Golden crispy fries tossed in spicy masala with tangy dip.', category: 'fastfood', price: 99, oldPrice: 129, weight: '250 g', stock: 80, badge: 'hot', images: ['https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400'] },
  { name: 'Chicken Momos', description: 'Steamed juicy momos stuffed with spiced chicken, served with fiery red chutney.', category: 'fastfood', price: 149, oldPrice: 179, weight: '8 pcs', stock: 60, badge: 'fresh', images: ['https://images.unsplash.com/photo-1534422298391-e4f8517b9f83?w=400'] },
  { name: 'Hot Dog Roll', description: 'Soft bun with smoky sausage, drizzled with mustard and ketchup.', category: 'fastfood', price: 89, oldPrice: 119, weight: '1 pc', stock: 70, badge: '', images: ['https://images.unsplash.com/photo-1612392062631-94b9f959e96e?w=400'] },
];

async function seedDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    await Product.deleteMany({});
    console.log('🗑️  Old products cleared');

    await Product.insertMany(sampleProducts);
    console.log(`✅ ${sampleProducts.length} products seeded successfully!`);

    console.log('\n🎉 Database ready! You can now start the server.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  }
}

seedDB();
