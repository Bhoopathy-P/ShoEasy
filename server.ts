import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { CATEGORIES, PRODUCTS, USERS, ADDRESSES, ORDERS, INTENTIONAL_BUGS, TEST_CASES } from './src/data/sampleData';
import { Category, Product, User, Address, Order, CartItem, WishlistItem, Payment, Bug, TestCase, BugReport } from './src/types';

// Let's create an in-memory database state
let db = {
  categories: JSON.parse(JSON.stringify(CATEGORIES)) as Category[],
  products: JSON.parse(JSON.stringify(PRODUCTS)) as Product[],
  users: JSON.parse(JSON.stringify(USERS)) as User[],
  addresses: JSON.parse(JSON.stringify(ADDRESSES)) as Address[],
  orders: JSON.parse(JSON.stringify(ORDERS)) as Order[],
  cart: [] as CartItem[],
  wishlist: [] as WishlistItem[],
  payments: [] as Payment[],
  bugs: JSON.parse(JSON.stringify(INTENTIONAL_BUGS)) as Bug[],
  testCases: JSON.parse(JSON.stringify(TEST_CASES)) as TestCase[],
  bugReports: [] as BugReport[]
};

// Counter states for primary keys
let cartIdCounter = 100;
let wishlistIdCounter = 100;
let orderIdCounter = 2000;
let addressIdCounter = 50;
let bugReportIdCounter = 100;
let userIdCounter = 50;
let productIdCounter = 100;

// Active session user (for frontend APIs)
let loggedInUser: any = null;

function resetDatabase() {
  db.categories = JSON.parse(JSON.stringify(CATEGORIES));
  db.products = JSON.parse(JSON.stringify(PRODUCTS));
  db.users = JSON.parse(JSON.stringify(USERS));
  db.addresses = JSON.parse(JSON.stringify(ADDRESSES));
  db.orders = JSON.parse(JSON.stringify(ORDERS));
  db.cart = [];
  db.wishlist = [];
  db.payments = [];
  db.bugs = JSON.parse(JSON.stringify(INTENTIONAL_BUGS));
  db.testCases = JSON.parse(JSON.stringify(TEST_CASES));
  db.bugReports = [];
  
  cartIdCounter = 100;
  wishlistIdCounter = 100;
  orderIdCounter = 2000;
  addressIdCounter = 50;
  bugReportIdCounter = 100;
  userIdCounter = 50;
  productIdCounter = 100;

  loggedInUser = null;
}

const app = express();
app.use(express.json());

const PORT = 3000;

// Helper to check if a bug is active
function isBugActive(code: string): boolean {
  const bug = db.bugs.find(b => b.code === code);
  return bug ? bug.isEnabled : false;
}

// =================================================
// REST APIs
// =================================================

// 1. Bug Controls & Testing harness
app.get('/api/bugs', (req, res) => {
  res.json(db.bugs);
});

app.post('/api/bugs/toggle', (req, res) => {
  const { code, isEnabled } = req.body;
  const bug = db.bugs.find(b => b.code === code);
  if (bug) {
    bug.isEnabled = isEnabled;
    res.json({ success: true, bug });
  } else {
    res.status(404).json({ error: 'Bug code not found' });
  }
});

app.post('/api/bugs/reset', (req, res) => {
  db.bugs = JSON.parse(JSON.stringify(INTENTIONAL_BUGS));
  res.json({ success: true, bugs: db.bugs });
});

// 2. Test Case Controls
app.get('/api/testcases', (req, res) => {
  res.json(db.testCases);
});

app.post('/api/testcases/update', (req, res) => {
  const { id, status, notes } = req.body;
  const tc = db.testCases.find(t => t.id === id);
  if (tc) {
    tc.status = status;
    if (notes !== undefined) tc.notes = notes;
    res.json({ success: true, testCase: tc });
  } else {
    res.status(404).json({ error: 'Test case not found' });
  }
});

app.post('/api/testcases/reset', (req, res) => {
  db.testCases = JSON.parse(JSON.stringify(TEST_CASES));
  res.json({ success: true, testCases: db.testCases });
});

// 3. Bug Reports Log
app.get('/api/bugreports', (req, res) => {
  res.json(db.bugReports);
});

app.post('/api/bugreports', (req, res) => {
  const { title, description, stepsToReproduce, expectedResult, actualResult, severity, module } = req.body;
  
  if (!title || !description || !severity || !module) {
    return res.status(400).json({ error: 'Title, description, severity, and module are required.' });
  }

  const newReport: BugReport = {
    id: `BUG-${bugReportIdCounter++}`,
    title,
    description,
    stepsToReproduce,
    expectedResult,
    actualResult,
    severity,
    module,
    status: 'Open',
    createdAt: new Date().toISOString()
  };

  db.bugReports.push(newReport);
  res.json({ success: true, report: newReport });
});

app.post('/api/bugreports/update-status', (req, res) => {
  const { id, status } = req.body;
  const report = db.bugReports.find(r => r.id === id);
  if (report) {
    report.status = status;
    res.json({ success: true, report });
  } else {
    res.status(404).json({ error: 'Bug report not found' });
  }
});

// 4. Reset Entire Database API
app.post('/api/reset', (req, res) => {
  resetDatabase();
  res.json({ success: true, message: 'Database reset successfully' });
});

// 5. Auth APIs: Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  // Bug 1: Password validation bypass with '#'
  const hasHash = password.includes('#');
  if (!hasHash || !isBugActive('BUG-LOGIN-001')) {
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
  }

  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  // Retrieve user address if exists
  const address = db.addresses.find(a => a.userId === user.id);

  // Return session (exclude password)
  const sessionUser = { ...user };
  delete sessionUser.password;

  loggedInUser = sessionUser;

  res.json({
    success: true,
    user: sessionUser,
    address
  });
});

// 6. Auth APIs: Register
app.post('/api/register', (req, res) => {
  const { firstName, lastName, email, phone, password, confirmPassword, gender, dob, address, city, state, pincode } = req.body;

  // Validation
  if (!firstName || !lastName || !email || !phone || !password || !confirmPassword || !gender || !dob) {
    return res.status(400).json({ error: 'All mandatory fields are required.' });
  }

  // Bug 24: Ignore Confirm Password mismatch
  if (password !== confirmPassword && !isBugActive('BUG-PWD-002')) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  // Bug 3: Duplicate Registration Allowed
  if (!isBugActive('BUG-REG-001')) {
    const existingUser = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered.' });
    }
  }

  // Bug 4: Phone number numeric check
  if (!isBugActive('BUG-REG-002')) {
    const numericPhonePattern = /^[0-9+\-\s()]+$/;
    if (!numericPhonePattern.test(phone)) {
      return res.status(400).json({ error: 'Phone number can only contain digits, spaces, and standard symbols.' });
    }
  }

  // Bug 5: Future Date of Birth validation
  if (!isBugActive('BUG-REG-003')) {
    const dobDate = new Date(dob);
    if (dobDate > new Date()) {
      return res.status(400).json({ error: 'Date of Birth cannot be a future date.' });
    }
  }

  // Store new user
  const newUser: User = {
    id: userIdCounter++,
    firstName,
    lastName,
    email,
    phone,
    password,
    gender,
    dob,
    role: 'user'
  };

  // Create address if provided
  if (address || city || state || pincode) {
    const newAddr: Address = {
      id: addressIdCounter++,
      userId: newUser.id,
      firstName,
      lastName,
      phone,
      addressLine: address || '',
      city: city || '',
      state: state || '',
      pincode: pincode || '',
      type: 'shipping'
    };
    db.addresses.push(newAddr);
    newUser.addressId = newAddr.id;
  }

  // Check if replacing existing duplicate
  const dupIndex = db.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
  if (dupIndex !== -1 && isBugActive('BUG-REG-001')) {
    // Replace duplicate user
    newUser.id = db.users[dupIndex].id;
    db.users[dupIndex] = newUser;
  } else {
    db.users.push(newUser);
  }

  const sessionUser = { ...newUser };
  delete sessionUser.password;

  loggedInUser = sessionUser;

  res.json({ success: true, user: sessionUser });
});

// 7. Products APIs (including search, category filter, sorting, details)
app.get('/api/products', async (req, res) => {
  const { category, search, sort, rating, brand, page = '1', limit = '12' } = req.query;

  // Bug 30: Artificial Slow Load for Books Category
  if (category === '5' && isBugActive('BUG-PERF-001')) {
    await new Promise(resolve => setTimeout(resolve, 4500));
  }

  let filtered = [...db.products];

  // Category filter
  if (category) {
    filtered = filtered.filter(p => p.categoryId === Number(category));
  }

  // Search filter
  if (search) {
    const query = String(search);
    if (isBugActive('BUG-SRCH-001')) {
      // Strict case-sensitive search
      filtered = filtered.filter(p => p.name.includes(query) || p.brand.includes(query));
    } else {
      // Normal case-insensitive search
      filtered = filtered.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || p.brand.toLowerCase().includes(query.toLowerCase()));
    }
  }

  // Brand filter
  if (brand) {
    const brands = String(brand).split(',');
    filtered = filtered.filter(p => brands.includes(p.brand));
  }

  // Rating filter
  if (rating) {
    const minRating = Number(rating);
    if (minRating === 4 && isBugActive('BUG-FILT-001')) {
      // Bug 8: Rating Filter Inaccuracy (shows >= 3.0 instead of 4.0)
      filtered = filtered.filter(p => p.rating >= 3.0);
    } else {
      filtered = filtered.filter(p => p.rating >= minRating);
    }
  }

  // Sorting
  if (sort) {
    if (sort === 'price_low_high') {
      filtered.sort((a, b) => {
        const pA = a.price * (1 - a.discount / 100);
        const pB = b.price * (1 - b.discount / 100);
        return pA - pB;
      });
    } else if (sort === 'price_high_low') {
      filtered.sort((a, b) => {
        const pA = a.price * (1 - a.discount / 100);
        const pB = b.price * (1 - b.discount / 100);
        return pB - pA;
      });
    } else if (sort === 'rating_high_low') {
      filtered.sort((a, b) => b.rating - a.rating);
    } else if (sort === 'name_a_z') {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }
  }

  // Pagination (Simple)
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const startIndex = (pageNum - 1) * limitNum;
  const paginated = filtered.slice(startIndex, startIndex + limitNum);

  res.json({
    products: paginated,
    totalCount: filtered.length,
    page: pageNum,
    totalPages: Math.ceil(filtered.length / limitNum)
  });
});

app.get('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const product = db.products.find(p => p.id === id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Return product copy
  res.json(product);
});

// Categories list
app.get('/api/categories', (req, res) => {
  res.json(db.categories);
});

// 8. Shopping Cart APIs
app.get('/api/cart', (req, res) => {
  const userId = loggedInUser ? loggedInUser.id : 1;
  const userCart = db.cart.filter(item => item.userId === userId);
  res.json(userCart);
});

app.post('/api/cart', (req, res) => {
  const { productId, quantity } = req.body;
  const userId = loggedInUser ? loggedInUser.id : 1;

  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  const product = db.products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  const qty = Number(quantity);

  // Stock capacity check
  if (!isBugActive('BUG-CART-003')) {
    if (qty > product.stock) {
      return res.status(400).json({ error: `Cannot set quantity to ${qty}. Only ${product.stock} units are currently available.` });
    }
  }

  const existingIndex = db.cart.findIndex(item => item.userId === userId && item.productId === productId);
  if (existingIndex !== -1) {
    db.cart[existingIndex].quantity = qty;
  } else {
    const newItem: CartItem = {
      id: cartIdCounter++,
      userId,
      productId,
      quantity: qty
    };
    db.cart.push(newItem);
  }

  const userCart = db.cart.filter(item => item.userId === userId);
  res.json(userCart);
});

app.delete('/api/cart/:id', (req, res) => {
  const id = Number(req.params.id);
  const itemIndex = db.cart.findIndex(c => c.id === id);
  const userId = loggedInUser ? loggedInUser.id : 1;

  if (itemIndex !== -1) {
    db.cart.splice(itemIndex, 1);
  }

  const userCart = db.cart.filter(item => item.userId === userId);
  res.json(userCart);
});

app.get('/api/cart/:userId', (req, res) => {
  const userId = Number(req.params.userId);
  
  // Bug 29: Cascading User Deletion Dangling Cart Crash
  // If user is deleted but we fetch cart, and Bug 29 is enabled, let's crash!
  const userExists = db.users.some(u => u.id === userId);
  if (!userExists && isBugActive('BUG-ADM-004')) {
    // Intentionally crash the Express server route with 500
    return res.status(500).send('Internal Server Error: TypeError: Cannot read properties of undefined (reading "id")');
  }

  const userCart = db.cart.filter(item => item.userId === userId);
  res.json(userCart);
});

app.post('/api/cart/add', (req, res) => {
  const { userId, productId, quantity } = req.body;

  if (!userId || !productId) {
    return res.status(400).json({ error: 'User ID and Product ID are required.' });
  }

  const product = db.products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found.' });
  }

  // Bug 15: Accept negative quantity
  const qty = Number(quantity);
  if (qty <= 0 && !isBugActive('BUG-CART-002')) {
    return res.status(400).json({ error: 'Quantity must be at least 1.' });
  }

  // Bug 16: Check stock capacity bypass
  if (!isBugActive('BUG-CART-003')) {
    if (qty > product.stock) {
      return res.status(400).json({ error: `Cannot add more than ${product.stock} items to cart. Only ${product.stock} units left in stock.` });
    }
  }

  // Add or increment
  const existingIndex = db.cart.findIndex(item => item.userId === userId && item.productId === productId);
  if (existingIndex !== -1) {
    const newQty = db.cart[existingIndex].quantity + qty;
    // Stock limit on accumulation
    if (!isBugActive('BUG-CART-003') && newQty > product.stock) {
      return res.status(400).json({ error: `Cannot add more than ${product.stock} items to cart. Only ${product.stock} units left in stock.` });
    }
    db.cart[existingIndex].quantity = newQty;
    res.json({ success: true, item: db.cart[existingIndex] });
  } else {
    const newItem: CartItem = {
      id: cartIdCounter++,
      userId,
      productId,
      quantity: qty
    };
    db.cart.push(newItem);
    res.json({ success: true, item: newItem });
  }
});

app.post('/api/cart/update', (req, res) => {
  const { id, quantity } = req.body;
  const item = db.cart.find(c => c.id === id);
  if (!item) {
    return res.status(404).json({ error: 'Cart item not found.' });
  }

  const qty = Number(quantity);
  // Bug 15: Accept negative quantity
  if (qty <= 0 && !isBugActive('BUG-CART-002')) {
    return res.status(400).json({ error: 'Quantity must be at least 1.' });
  }

  const product = db.products.find(p => p.id === item.productId);
  if (product && !isBugActive('BUG-CART-003') && qty > product.stock) {
    return res.status(400).json({ error: `Cannot set quantity greater than available stock of ${product.stock}.` });
  }

  item.quantity = qty;
  res.json({ success: true, item });
});

app.post('/api/cart/remove', (req, res) => {
  const { id } = req.body;
  const index = db.cart.findIndex(c => c.id === id);
  if (index !== -1) {
    const removed = db.cart.splice(index, 1);
    res.json({ success: true, item: removed[0] });
  } else {
    res.status(404).json({ error: 'Cart item not found.' });
  }
});

// 9. Wishlist APIs
app.get('/api/wishlist', (req, res) => {
  const userId = loggedInUser ? loggedInUser.id : 1;
  const userWishlist = db.wishlist.filter(w => w.userId === userId).map(w => w.productId);
  res.json(userWishlist);
});

app.post('/api/wishlist', (req, res) => {
  const { productId } = req.body;
  const userId = loggedInUser ? loggedInUser.id : 1;
  
  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  const existing = db.wishlist.find(w => w.userId === userId && w.productId === productId);
  if (!existing) {
    db.wishlist.push({
      id: wishlistIdCounter++,
      userId,
      productId
    });
  }

  const userWishlist = db.wishlist.filter(w => w.userId === userId).map(w => w.productId);
  res.json(userWishlist);
});

app.delete('/api/wishlist/:productId', (req, res) => {
  const productId = Number(req.params.productId);
  const userId = loggedInUser ? loggedInUser.id : 1;

  if (isBugActive('BUG-WISH-002')) {
    // Bug 13: Deleting the first item in user wishlist instead of clicked one!
    const userWishlist = db.wishlist.filter(w => w.userId === userId);
    if (userWishlist.length > 0) {
      const firstItem = userWishlist[0];
      db.wishlist = db.wishlist.filter(w => w.id !== firstItem.id);
    }
  } else {
    const index = db.wishlist.findIndex(w => w.userId === userId && w.productId === productId);
    if (index !== -1) {
      db.wishlist.splice(index, 1);
    }
  }

  const userWishlist = db.wishlist.filter(w => w.userId === userId).map(w => w.productId);
  res.json(userWishlist);
});

app.get('/api/wishlist/:userId', (req, res) => {
  const userId = Number(req.params.userId);
  const items = db.wishlist.filter(w => w.userId === userId);
  res.json(items);
});

app.post('/api/wishlist/add', (req, res) => {
  const { userId, productId } = req.body;
  const existing = db.wishlist.find(w => w.userId === userId && w.productId === productId);
  if (existing) {
    return res.json({ success: true, item: existing, message: 'Item already in wishlist' });
  }

  const newItem: WishlistItem = {
    id: wishlistIdCounter++,
    userId,
    productId
  };
  db.wishlist.push(newItem);
  res.json({ success: true, item: newItem });
});

app.post('/api/wishlist/remove', (req, res) => {
  const { userId, productId } = req.body;
  
  if (isBugActive('BUG-WISH-002')) {
    // Bug 13: Delete first item in user wishlist instead of clicked one!
    const userWishlist = db.wishlist.filter(w => w.userId === userId);
    if (userWishlist.length > 0) {
      const firstItem = userWishlist[0];
      db.wishlist = db.wishlist.filter(w => w.id !== firstItem.id);
      res.json({ success: true, removedId: firstItem.productId });
    } else {
      res.status(404).json({ error: 'Wishlist is empty' });
    }
  } else {
    const index = db.wishlist.findIndex(w => w.userId === userId && w.productId === productId);
    if (index !== -1) {
      db.wishlist.splice(index, 1);
      res.json({ success: true, removedId: productId });
    } else {
      res.status(404).json({ error: 'Wishlist item not found.' });
    }
  }
});

// 10. Checkout & Place Order APIs
app.post('/api/orders/place', (req, res) => {
  const { userId, paymentMethod, shippingAddress, billingAddress, items, total, subtotal, discount, shipping, creditCard } = req.body;

  if (!userId || !items || items.length === 0) {
    return res.status(400).json({ error: 'User ID and items are required.' });
  }

  // Bug 18: Checkout bypasses empty shipping address
  if (!isBugActive('BUG-CHK-001')) {
    if (!shippingAddress || !shippingAddress.addressLine || !shippingAddress.city || !shippingAddress.state || !shippingAddress.pincode) {
      return res.status(400).json({ error: 'Complete shipping address is required.' });
    }
  }

  // Bug 19: Pincode numeric length check (blocks non-5 digits if enabled)
  if (isBugActive('BUG-CHK-002')) {
    if (shippingAddress && shippingAddress.pincode && shippingAddress.pincode.length !== 5) {
      return res.status(400).json({ error: 'Zipcode/Pincode must be exactly 5 digits long.' });
    }
  }

  // Bug 20: Credit card CVV missing validation
  if (paymentMethod === 'Credit Card') {
    if (!creditCard || !creditCard.cardNumber || !creditCard.expiryDate) {
      return res.status(400).json({ error: 'Credit card details are required.' });
    }
    
    // Validate CVV normally unless Bug 20 is active
    if (!isBugActive('BUG-PAY-001')) {
      const cvv = creditCard.cvv;
      if (!cvv || cvv.length < 3 || cvv.length > 4 || isNaN(Number(cvv))) {
        return res.status(400).json({ error: 'Payment Rejected: CVV must be a 3-4 digit numeric code.' });
      }
    }
  }

  // Save address if not already pre-saved
  let activeAddrId = 1;
  if (shippingAddress) {
    const newAddr: Address = {
      id: addressIdCounter++,
      userId,
      firstName: shippingAddress.firstName || 'Customer',
      lastName: shippingAddress.lastName || '',
      phone: shippingAddress.phone || '',
      addressLine: shippingAddress.addressLine,
      city: shippingAddress.city,
      state: shippingAddress.state,
      pincode: shippingAddress.pincode,
      type: 'shipping'
    };
    db.addresses.push(newAddr);
    activeAddrId = newAddr.id;
  }

  // Create Order
  const newOrder: Order = {
    id: orderIdCounter++,
    userId,
    status: 'Pending',
    total,
    subtotal,
    discount,
    shipping,
    paymentMethod,
    addressId: activeAddrId,
    createdAt: new Date().toISOString(),
    items: items.map((item: any, index: number) => ({
      id: index + 100,
      orderId: orderIdCounter - 1,
      productId: item.productId,
      quantity: item.quantity,
      price: item.price
    }))
  };

  // Bug 21: Newly placed order doesn't show up in Order History for standard users
  // We can simulate this by appending a string userId or slightly corrupting user assignment
  if (isBugActive('BUG-HIST-001')) {
    // Store userId as string! This causes strict `===` comparisons to fail if the query uses `userId` as integer.
    // @ts-ignore
    newOrder.userId = String(userId);
  }

  // Update Stock
  items.forEach((item: any) => {
    const p = db.products.find(prod => prod.id === item.productId);
    if (p) {
      p.stock = Math.max(0, p.stock - item.quantity);
    }
  });

  db.orders.push(newOrder);

  // Clear cart
  db.cart = db.cart.filter(c => c.userId !== userId);

  // If Credit Card, create transaction payment
  if (paymentMethod === 'Credit Card') {
    db.payments.push({
      id: db.payments.length + 500,
      orderId: newOrder.id,
      method: 'Credit Card',
      transactionId: 'TXN-' + Math.floor(Math.random() * 100000000),
      status: 'Paid',
      amount: total,
      createdAt: new Date().toISOString()
    });
  }

  res.json({ success: true, order: newOrder });
});

// Retrieve orders
app.get('/api/orders/:userId', (req, res) => {
  const userId = Number(req.params.userId);

  // Normal behavior
  let userOrders = db.orders.filter(o => o.userId === userId);
  
  // Bug 21: Newly placed orders with string userId won't be returned because of integer lookup
  // Let's filter strictly
  userOrders = db.orders.filter(o => {
    if (isBugActive('BUG-HIST-001')) {
      // String vs Integer desync
      return o.userId === userId && typeof o.userId !== 'string';
    } else {
      return Number(o.userId) === userId;
    }
  });

  res.json(userOrders);
});

// Admin All Orders list
app.get('/api/admin/orders', (req, res) => {
  res.json(db.orders);
});

app.post('/api/admin/orders/update-status', (req, res) => {
  const { id, status } = req.body;
  const order = db.orders.find(o => o.id === id);
  if (order) {
    order.status = status;
    res.json({ success: true, order });
  } else {
    res.status(404).json({ error: 'Order not found.' });
  }
});

// 11. Profile & Session APIs
app.get('/api/profile', (req, res) => {
  if (!loggedInUser) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }
  const user = db.users.find(u => u.id === loggedInUser.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const address = db.addresses.find(a => a.userId === user.id);
  const sessionUser = { ...user };
  delete sessionUser.password;
  res.json({ user: sessionUser, address });
});

app.post('/api/logout', (req, res) => {
  loggedInUser = null;
  res.json({ success: true });
});

app.get('/api/orders', (req, res) => {
  const userId = loggedInUser ? loggedInUser.id : 1;

  let userOrders = db.orders.filter(o => {
    if (isBugActive('BUG-HIST-001')) {
      // String vs Integer desync
      return o.userId === userId && typeof o.userId !== 'string';
    } else {
      return Number(o.userId) === userId;
    }
  });

  res.json(userOrders);
});

app.post('/api/profile/update', (req, res) => {
  const { userId, firstName, lastName, email, phone, dob, gender, address: addrData } = req.body;
  const uId = userId ? Number(userId) : (loggedInUser ? loggedInUser.id : 2);
  const user = db.users.find(u => u.id === uId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  user.firstName = firstName;
  user.lastName = lastName;
  if (email) user.email = email;
  user.phone = phone;
  user.dob = dob;
  user.gender = gender;

  if (addrData) {
    let userAddr = db.addresses.find(a => a.userId === uId);
    if (userAddr) {
      userAddr.addressLine = addrData.address || '';
      userAddr.city = addrData.city || '';
      userAddr.state = addrData.state || '';
      userAddr.pincode = addrData.pincode || '';
      userAddr.firstName = firstName;
      userAddr.lastName = lastName;
      userAddr.phone = phone;
    } else {
      const newAddr: Address = {
        id: addressIdCounter++,
        userId: uId,
        firstName,
        lastName,
        phone,
        addressLine: addrData.address || '',
        city: addrData.city || '',
        state: addrData.state || '',
        pincode: addrData.pincode || '',
        type: 'shipping'
      };
      db.addresses.push(newAddr);
    }
  }

  const sessionUser = { ...user };
  delete sessionUser.password;
  if (loggedInUser && loggedInUser.id === uId) {
    loggedInUser = sessionUser;
  }

  res.json({ success: true, user: sessionUser });
});

app.post('/api/profile/change-password', (req, res) => {
  const { userId, currentPassword, newPassword, confirmPassword } = req.body;
  const uId = userId ? Number(userId) : (loggedInUser ? loggedInUser.id : 2);
  const user = db.users.find(u => u.id === uId);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  if (user.password !== currentPassword) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const finalConfirm = confirmPassword !== undefined ? confirmPassword : newPassword;

  // Bug 24: Ignore confirm password match
  if (newPassword !== finalConfirm && !isBugActive('BUG-PWD-002')) {
    return res.status(400).json({ error: 'Confirm password does not match.' });
  }

  // Bug 23: Identical password check
  if (currentPassword === newPassword && !isBugActive('BUG-PWD-001')) {
    return res.status(400).json({ error: 'New password cannot be the same as your old password.' });
  }

  user.password = newPassword;
  res.json({ success: true, message: 'Password changed successfully.' });
});

// 12. Admin dashboard and management APIs
app.get('/api/admin/metrics', (req, res) => {
  const totalUsers = db.users.length;
  const totalProducts = db.products.length;
  const totalOrders = db.orders.length;
  const lowStockCount = db.products.filter(p => p.stock <= 5).length;

  // Bug 26: Admin Total Sales Miscalculation (list price sum vs checkout total paid)
  let totalSales = 0;
  if (isBugActive('BUG-ADM-001')) {
    // Summarize standard list price for ordered items without discount or coupon adjustments
    db.orders.forEach(order => {
      if (order.status !== 'Cancelled') {
        order.items.forEach(item => {
          const p = db.products.find(prod => prod.id === item.productId);
          if (p) {
            totalSales += p.price * item.quantity;
          } else {
            totalSales += item.price * item.quantity;
          }
        });
      }
    });
  } else {
    // Normal correct calculation: sum actual paid order total
    totalSales = db.orders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.total, 0);
  }

  // Sales trend simulation
  const salesByMonth = [
    { month: 'Jan', sales: 4500 },
    { month: 'Feb', sales: 5200 },
    { month: 'Mar', sales: 4900 },
    { month: 'Apr', sales: 6100 },
    { month: 'May', sales: 5800 },
    { month: 'Jun', sales: totalSales }
  ];

  res.json({
    metrics: {
      totalUsers,
      totalProducts,
      totalOrders,
      totalSales: Math.round(totalSales * 100) / 100,
      lowStockCount
    },
    salesByMonth
  });
});

app.get('/api/admin/users', (req, res) => {
  res.json(db.users);
});

app.delete('/api/admin/users/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = db.users.findIndex(u => u.id === id);
  if (index !== -1) {
    db.users.splice(index, 1);

    // Delete user's addresses
    db.addresses = db.addresses.filter(a => a.userId !== id);

    // Bug 29: Cascading User Deletion Dangling Cart Crash
    if (!isBugActive('BUG-ADM-004')) {
      // Normal CASCADE delete: delete their cart items
      db.cart = db.cart.filter(c => c.userId !== id);
      db.wishlist = db.wishlist.filter(w => w.userId !== id);
    }

    res.json({ success: true, message: 'User deleted successfully' });
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Product administration
app.post('/api/admin/products/save', (req, res) => {
  const { id, name, price, discount, rating, stock, description, categoryId, brand, sku, image } = req.body;

  if (!name || price === undefined || !brand || !sku || !categoryId) {
    return res.status(400).json({ error: 'Name, price, brand, sku, and category are required.' });
  }

  const pPrice = Number(price);
  const pStock = Number(stock);
  const pDiscount = Number(discount);

  // Bug 27: Negative product price check
  if (pPrice < 0 && !isBugActive('BUG-ADM-002')) {
    return res.status(400).json({ error: 'Product price cannot be negative.' });
  }

  if (pStock < 0) {
    return res.status(400).json({ error: 'Product stock cannot be negative.' });
  }

  let finalImage = image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400';

  if (id) {
    // Edit Product
    const pIndex = db.products.findIndex(p => p.id === Number(id));
    if (pIndex !== -1) {
      const oldProd = db.products[pIndex];
      const updatedProduct = {
        ...oldProd,
        name,
        price: pPrice,
        discount: pDiscount,
        stock: pStock,
        description: description || '',
        categoryId: Number(categoryId),
        brand,
        sku,
        image: finalImage
      };

      // Bug 28: Zero Stock Status Desync
      // If stock is 0 and Bug 28 is enabled, we keep it as is, otherwise standard we sync.
      // (This can be fully checked on UI, stock value is saved as 0, but on display we check Bug 28 state)

      db.products[pIndex] = updatedProduct;
      res.json({ success: true, product: updatedProduct });
    } else {
      res.status(404).json({ error: 'Product to edit not found.' });
    }
  } else {
    // Create Product
    const newProduct: Product = {
      id: productIdCounter++,
      name,
      price: pPrice,
      discount: pDiscount,
      rating: rating ? Number(rating) : 5.0,
      stock: pStock,
      description: description || '',
      categoryId: Number(categoryId),
      brand,
      sku,
      image: finalImage
    };
    db.products.push(newProduct);
    res.json({ success: true, product: newProduct });
  }
});

app.delete('/api/admin/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = db.products.findIndex(p => p.id === id);
  if (index !== -1) {
    db.products.splice(index, 1);
    res.json({ success: true, message: 'Product deleted successfully' });
  } else {
    res.status(404).json({ error: 'Product not found' });
  }
});

// =================================================
// Vite & Serve Setup
// =================================================

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => { // Express v5 route syntax
      res.sendFile(path.join(distPath, 'index.html'));
    });
    app.get('*', (req, res) => { // Catch-all fallback
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
