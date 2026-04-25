# 🛒 MixBasket Backend API

**Owner:** Kapil Vyas  
**Instagram:** @official_mix_basket  
**Phone:** +91 63982 22164

---

## ⚡ Quick Setup (Step by Step)

### Step 1 — Install Node.js
Download from: https://nodejs.org (Choose LTS version)

### Step 2 — MongoDB Atlas (Free Cloud Database)
1. Go to: https://mongodb.com/atlas
2. Create free account → Click "Create a Free Cluster"
3. Choose provider: AWS → Region: Mumbai (ap-south-1)
4. Cluster name: `mixbasket`
5. Click "Create" (takes ~3 min)
6. **Network Access** → Add IP → "Allow Access from Anywhere" (0.0.0.0/0)
7. **Database Access** → Add new user → set username & password
8. **Connect** → "Connect your application" → Copy the connection string
   - It looks like: `mongodb+srv://kapil:yourpassword@cluster0.xxxxx.mongodb.net/mixbasket`

### Step 3 — Setup Project
```bash
# Go to the backend folder
cd mixbasket-backend

# Install all packages
npm install

# Create .env file (copy from .env.example)
copy .env.example .env        # Windows
# OR
cp .env.example .env          # Mac/Linux

# Edit .env file — add your MongoDB URI and other values
```

### Step 4 — Fill .env File
Open `.env` and replace these values:
```
MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/mixbasket
JWT_SECRET=any_long_random_string_here_minimum_32_chars
ADMIN_SECRET=your_admin_secret_password
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5500
```

### Step 5 — Seed Database (Add sample products)
```bash
node seed.js
```
Output should say: ✅ 21 products seeded successfully!

### Step 6 — Start Server
```bash
# Development (auto-restart on file change)
npm run dev

# OR Production
npm start
```

You should see:
```
✅ MongoDB Atlas Connected — MixBasket DB Ready!
🚀 MixBasket Server running on PORT 5000
```

### Step 7 — Test API
Open browser and visit: http://localhost:5000
You should see the API welcome message.

---

## 📡 API Endpoints Reference

### Auth Routes (/api/auth)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Register new user | ❌ |
| POST | /api/auth/login | Login user | ❌ |
| GET | /api/auth/me | Get my profile | ✅ |
| PUT | /api/auth/update-profile | Update name/phone | ✅ |
| PUT | /api/auth/change-password | Change password | ✅ |
| POST | /api/auth/add-address | Add delivery address | ✅ |
| DELETE | /api/auth/address/:id | Delete address | ✅ |
| POST | /api/auth/register-admin | Create admin account | ❌ (secret) |

### Products (/api/products)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/products | Get all products | ❌ |
| GET | /api/products?category=fruits | Filter by category | ❌ |
| GET | /api/products?search=apple | Search products | ❌ |
| GET | /api/products/:id | Get single product | ❌ |
| POST | /api/products | Add product | Admin |
| PUT | /api/products/:id | Update product | Admin |
| DELETE | /api/products/:id | Delete product | Admin |
| POST | /api/products/:id/review | Add review | ✅ |

### Cart (/api/cart)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/cart | Get my cart | ✅ |
| POST | /api/cart/add | Add item to cart | ✅ |
| PUT | /api/cart/update | Update item qty | ✅ |
| DELETE | /api/cart/remove/:id | Remove item | ✅ |
| DELETE | /api/cart/clear | Clear cart | ✅ |
| POST | /api/cart/promo | Apply promo code | ✅ |

### Orders (/api/orders)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/orders/place | Place order | ✅ |
| GET | /api/orders/my-orders | My order history | ✅ |
| GET | /api/orders/:id | Get order details | ✅ |
| PUT | /api/orders/:id/cancel | Cancel order | ✅ |
| GET | /api/orders/admin/all | All orders | Admin |
| PUT | /api/orders/admin/:id/status | Update status | Admin |
| GET | /api/orders/admin/stats | Dashboard stats | Admin |

---

## 🧪 Test with these Promo Codes
- `FRESH50` — ₹50 off on orders above ₹200
- `DRINK3` — 15% off on orders above ₹100
- `WEEKEND100` — ₹100 off on orders above ₹599
- `KAPIL10` — 10% off on any order

---

## 🚀 Deploy on Railway (Free Hosting)

1. Push code to GitHub:
```bash
git init
git add .
git commit -m "MixBasket backend"
git remote add origin https://github.com/YOUR_USERNAME/mixbasket-backend
git push -u origin main
```

2. Go to: https://railway.app
3. "New Project" → "Deploy from GitHub repo"
4. Select your repo
5. Go to "Variables" tab → Add all your .env variables
6. Railway gives you a live URL like: `https://mixbasket-backend-production.up.railway.app`
7. Update FRONTEND_URL in Railway variables to your frontend URL

---

## 🔗 Connect Frontend to Backend

In your `mixbasket.html`, add this at top of `<script>`:
```javascript
const API_BASE = 'https://your-railway-url.railway.app/api';
// OR for local testing:
// const API_BASE = 'http://localhost:5000/api';

// Example: Login
async function loginUser(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (data.success) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
  }
  return data;
}

// Example: Get Products
async function fetchProducts(category = 'all') {
  const url = category === 'all'
    ? `${API_BASE}/products`
    : `${API_BASE}/products?category=${category}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.products;
}

// Example: Add to Cart (API)
async function addToCartAPI(productId, qty = 1) {
  const token = localStorage.getItem('token');
  const res = await fetch(`${API_BASE}/cart/add`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ productId, qty })
  });
  return await res.json();
}
```

---

## 📁 Folder Structure
```
mixbasket-backend/
├── server.js          ← Entry point, starts the server
├── seed.js            ← Run once to add products to DB
├── package.json       ← Dependencies
├── .env.example       ← Copy this to .env and fill values
├── .gitignore         ← Don't push .env to GitHub!
├── models/
│   ├── User.js        ← User schema (auth, addresses, wishlist)
│   ├── Product.js     ← Product schema (with reviews)
│   ├── Order.js       ← Order schema (full lifecycle)
│   └── Cart.js        ← Cart schema (persistent)
├── routes/
│   ├── auth.js        ← Register, Login, Profile
│   ├── products.js    ← CRUD + Reviews + Search
│   ├── cart.js        ← Cart management + Promo codes
│   ├── orders.js      ← Place order + Order tracking
│   └── users.js       ← Admin user management
└── middleware/
    └── auth.js        ← JWT verification + Role check
```
