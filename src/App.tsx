import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Heart, User as UserIcon, Settings, ChevronRight, HelpCircle, Star, ArrowLeft, RefreshCw, Layers, ShieldCheck, PlayCircle, Eye, EyeOff } from 'lucide-react';
import { Product, Category, CartItem, TestCase, Bug } from './types';

// Subcomponents
import QAWorkspace from './components/QAWorkspace';
import AdminPanel from './components/AdminPanel';
import LoginModal from './components/LoginModal';
import HomeDashboard from './components/HomeDashboard';
import CartPage from './components/CartPage';
import WishlistPage from './components/WishlistPage';
import CheckoutPage from './components/CheckoutPage';
import ProfilePage from './components/ProfilePage';

export default function App() {
  // Navigation states
  const [currentView, setCurrentView] = useState<'splash' | 'home' | 'details' | 'cart' | 'wishlist' | 'checkout' | 'profile' | 'admin'>('splash');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Layout states
  const [isQaExpanded, setIsQaExpanded] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [rememberedEmail, setRememberedEmail] = useState('');

  // Core Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentAddress, setCurrentAddress] = useState<any>(null);

  // Active category selected
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  // Seed / Initial Loader
  const loadInitialData = async () => {
    try {
      // Fetch products
      const prodRes = await fetch('/api/products?limit=100');
      if (prodRes.ok) {
        const data = await prodRes.json();
        setProducts(data.products);
      }

      // Fetch categories
      const catRes = await fetch('/api/categories');
      if (catRes.ok) {
        const data = await catRes.json();
        setCategories(data);
      }

      // Fetch bugs
      const bugRes = await fetch('/api/bugs');
      if (bugRes.ok) {
        const data = await bugRes.json();
        setBugs(data);
      }

      // Fetch test cases
      const tcRes = await fetch('/api/testcases');
      if (tcRes.ok) {
        const data = await tcRes.json();
        setTestCases(data);
      }

      // Fetch cart
      const cartRes = await fetch('/api/cart');
      if (cartRes.ok) {
        const data = await cartRes.json();
        setCartItems(data);
      }

      // Fetch wishlist
      const wishRes = await fetch('/api/wishlist');
      if (wishRes.ok) {
        const data = await wishRes.json();
        setWishlistIds(data);
      }

      // Fetch active session user profile
      const profRes = await fetch('/api/profile');
      if (profRes.ok) {
        const data = await profRes.json();
        setCurrentUser(data.user);
        setCurrentAddress(data.address);
      } else {
        setCurrentUser(null);
        setCurrentAddress(null);
      }
    } catch (err) {
      console.error('Error fetching initial shop data:', err);
    }
  };

  useEffect(() => {
    loadInitialData();

    // Auto fade splash screen after 2.2 seconds
    const splashTimer = setTimeout(() => {
      setCurrentView(prev => prev === 'splash' ? 'home' : prev);
    }, 2200);

    return () => clearTimeout(splashTimer);
  }, []);

  // Bug checker helper
  const isBugActive = (code: string): boolean => {
    const found = bugs.find(b => b.code === code);
    return found ? found.isEnabled : false;
  };

  // API wrappers
  const handleToggleBug = async (code: string, isEnabled: boolean) => {
    try {
      const res = await fetch('/api/bugs/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, isEnabled })
      });
      if (res.ok) {
        const updatedBugs = await res.json();
        setBugs(updatedBugs);
        // Refresh products and cart computations instantly!
        const prodRes = await fetch('/api/products?limit=100');
        if (prodRes.ok) {
          const data = await prodRes.json();
          setProducts(data.products);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetBugs = async () => {
    try {
      const res = await fetch('/api/bugs/reset', { method: 'POST' });
      if (res.ok) {
        const updatedBugs = await res.json();
        setBugs(updatedBugs);
        alert('All 30 intentional software bugs are now ENABLED (Active) for testing practice!');
        loadInitialData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateTestCase = async (id: string, status: 'Passed' | 'Failed' | 'Unexecuted', notes: string) => {
    try {
      const res = await fetch('/api/testcases/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status, notes })
      });
      if (res.ok) {
        const updatedTCs = await res.json();
        setTestCases(updatedTCs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetTestCases = async () => {
    try {
      const res = await fetch('/api/testcases/reset', { method: 'POST' });
      if (res.ok) {
        const updatedTCs = await res.json();
        setTestCases(updatedTCs);
        alert('All test case execution metrics have been cleared.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetAllData = async () => {
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      if (res.ok) {
        alert('Platform seeded database, product stocks, active cart counts, and test metrics successfully reset!');
        loadInitialData();
        setCurrentView('home');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Cart operations
  const handleAddToCart = async (product: Product) => {
    // Bug 16: bypass stock limits
    const bypassStock = isBugActive('BUG-CART-003');
    const existing = cartItems.find(it => it.productId === product.id);
    const existingQty = existing ? existing.quantity : 0;

    if (!bypassStock && existingQty >= product.stock) {
      alert(`Out of Stock Alert:\nCannot add more items. Only ${product.stock} units are currently available in the warehouse.`);
      return;
    }

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, quantity: existingQty + 1 })
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data);
        alert(`"${product.name}" added to shopping cart!`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateCartQty = async (cartItemId: number, quantity: number) => {
    const item = cartItems.find(it => it.id === cartItemId);
    if (!item) return;

    if (quantity <= 0 && !isBugActive('BUG-CART-002')) {
      handleRemoveCartItem(cartItemId);
      return;
    }

    // Stock boundary check
    const prod = products.find(p => p.id === item.productId);
    if (prod && !isBugActive('BUG-CART-003') && quantity > prod.stock) {
      alert(`Out of Stock Alert:\nCannot set quantity to ${quantity}. Only ${prod.stock} units are available in the warehouse.`);
      return;
    }

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: item.productId, quantity })
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveCartItem = async (cartItemId: number) => {
    try {
      const res = await fetch(`/api/cart/${cartItemId}`, { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Wishlist operations
  const handleToggleWishlist = async (product: Product) => {
    try {
      const isCurrentlyWishlisted = wishlistIds.includes(product.id);
      const method = isCurrentlyWishlisted ? 'DELETE' : 'POST';
      const url = isCurrentlyWishlisted ? `/api/wishlist/${product.id}` : '/api/wishlist';
      
      const headers = method === 'POST' ? { 'Content-Type': 'application/json' } : undefined;
      const body = method === 'POST' ? JSON.stringify({ productId: product.id }) : undefined;

      const res = await fetch(url, { method, headers, body });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Checkout values passing
  const [checkoutTotals, setCheckoutTotals] = useState<any>(null);
  const handleProceedToCheckout = (totals: any) => {
    if (!currentUser) {
      alert('Authentication Required:\nPlease log in or register a testing account before checking out.');
      setIsLoginModalOpen(true);
      return;
    }
    setCheckoutTotals(totals);
    setCurrentView('checkout');
  };

  // Auth actions
  const handleLoginSuccess = (user: any, address: any) => {
    setCurrentUser(user);
    setCurrentAddress(address);
    loadInitialData(); // reload cart/wishlist for specific user if any
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/logout', { method: 'POST' });
      setCurrentUser(null);
      setCurrentAddress(null);
      setCartItems([]);
      setWishlistIds([]);
      // Bug 20: session remains partially active on logout
      if (isBugActive('BUG-LGN-004')) {
        alert('Validation Bug Trace: Logged out successfully, but BUG-LGN-004 is active! The session details are cached locally. Clicking the profile tab might still prefill user coordinates.');
      } else {
        alert('Successfully logged out of ShopEasy session.');
        setCurrentView('home');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Dynamic products for wishlist page
  const wishlistProducts = products.filter(p => wishlistIds.includes(p.id));

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row h-screen overflow-hidden font-sans text-slate-800 selection:bg-slate-800 selection:text-white">
      
      {/* ================================================= */}
      {/* SPLASH SCREEN ROUTER OVERLAY */}
      {/* ================================================= */}
      {currentView === 'splash' && (
        <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center text-white z-[100] p-4" id="splash_screen_viewport">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="text-center space-y-4"
          >
            <div className="h-16 w-16 bg-white text-slate-900 rounded-2xl flex items-center justify-center mx-auto shadow-xl">
              <ShoppingBag className="h-10 w-10 text-slate-900" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">ShopEasy™</h1>
            <p className="text-slate-400 text-sm font-semibold max-w-xs">E-Commerce QA Manual Software Testing Playground</p>
            
            {/* Loading Spinner */}
            <div className="pt-6">
              <div className="h-1.5 w-40 bg-slate-800 rounded-full mx-auto overflow-hidden">
                <div className="bg-emerald-400 h-full w-24 animate-infinite-scroll rounded-full" />
              </div>
              <span className="text-[10px] text-slate-500 font-mono block mt-2">INITIALIZING TESTBED CHANNELS...</span>
            </div>

            {/* Bypass button for quick test runs */}
            <button
              onClick={() => setCurrentView('home')}
              className="mt-6 text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
            >
              Skip Loading Screen &rarr;
            </button>
          </motion.div>
        </div>
      )}

      {/* ================================================= */}
      {/* LEFT COLUMN: LIVE STOREFRONT FRAME */}
      {/* ================================================= */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0 bg-slate-50">
        {/* Navigation Navbar bar */}
        <header className="bg-white border-b border-slate-200 shrink-0 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
            {/* Brand Logo */}
            <button 
              onClick={() => {
                setSelectedCategoryId(null);
                setCurrentView('home');
              }}
              className="flex items-center space-x-2 text-slate-900 cursor-pointer"
              id="header_logo_btn"
            >
              <div className="h-9 w-9 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-xs">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div className="text-left">
                <h1 className="text-lg font-black tracking-tight leading-none text-slate-900">ShopEasy</h1>
                <span className="text-[9px] text-emerald-600 font-extrabold uppercase tracking-widest block">Practice Lab</span>
              </div>
            </button>

            {/* Icons links */}
            <div className="flex items-center space-x-3 text-xs font-semibold">
              <button
                onClick={() => setCurrentView('home')}
                className={`py-1.5 px-3 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer ${
                  currentView === 'home' ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-600'
                }`}
                id="nav_catalog_btn"
              >
                Catalog
              </button>

              {/* Wishlist Icon */}
              <button
                onClick={() => setCurrentView('wishlist')}
                className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="View Wishlist"
                id="nav_wishlist_btn"
              >
                <Heart className="h-4.5 w-4.5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-extrabold text-[9px] h-4 w-4 flex items-center justify-center rounded-full animate-pulse shadow-xs">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              {/* Cart Icon */}
              <button
                onClick={() => setCurrentView('cart')}
                className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                title="View Shopping Cart"
                id="nav_cart_btn"
              >
                <ShoppingBag className="h-4.5 w-4.5" />
                {cartItems.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-slate-900 text-white font-extrabold text-[9px] h-4 w-4 flex items-center justify-center rounded-full shadow-xs">
                    {cartItems.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                )}
              </button>

              {/* Profile button */}
              <button
                onClick={() => currentUser ? setCurrentView('profile') : setIsLoginModalOpen(true)}
                className="flex items-center space-x-1 py-1.5 px-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-700 transition-colors cursor-pointer"
                id="nav_profile_btn"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {currentUser ? `${currentUser.firstName}` : 'Sign In'}
                </span>
              </button>

              {/* Admin Button */}
              {(currentUser?.role === 'admin' || isBugActive('BUG-ADM-001') || true) && (
                <button
                  onClick={() => setCurrentView('admin')}
                  className={`p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer border ${
                    currentView === 'admin' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white border-slate-200'
                  }`}
                  title="Admin Dashboard"
                  id="nav_admin_btn"
                >
                  <Settings className="h-4 w-4 animate-spin-slow" />
                </button>
              )}

              {/* Toggle QA Sidebar (visible on screens) */}
              <button
                onClick={() => setIsQaExpanded(!isQaExpanded)}
                className={`py-1.5 px-2.5 rounded-lg font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                  isQaExpanded 
                    ? 'bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600' 
                    : 'bg-white text-emerald-600 border-emerald-200 hover:bg-slate-50'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span className="hidden md:inline">QA Panel {isQaExpanded ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Storefront Main Viewport */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-7xl mx-auto h-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="h-full"
              >
                {/* 1. HOME CATALOG */}
                {currentView === 'home' && (
                  <HomeDashboard
                    products={products}
                    categories={categories}
                    wishlistProductIds={wishlistIds}
                    onViewProductDetails={(p) => {
                      setSelectedProduct(p);
                      setCurrentView('details');
                    }}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onCategorySelect={setSelectedCategoryId}
                    selectedCategoryId={selectedCategoryId}
                    isTrendingMissingItem={isBugActive('BUG-HOME-001')}
                    isRatingGlitchActive={isBugActive('BUG-DET-003')}
                    isStockGlitchActive={isBugActive('BUG-DET-001')}
                    isImageGlitchActive={isBugActive('BUG-DET-002')}
                  />
                )}

                {/* 2. PRODUCT DETAILS PAGE */}
                {currentView === 'details' && selectedProduct && (
                  <div className="space-y-6" id="product_details_viewport">
                    <button
                      onClick={() => setCurrentView('home')}
                      className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back to Catalog
                    </button>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                      {/* Left: Product Image */}
                      <div className="aspect-square bg-slate-50 rounded-xl overflow-hidden border flex items-center justify-center">
                        <img
                          src={isBugActive('BUG-DET-002') && selectedProduct.sku === 'ELEC-LPT-002' 
                            ? 'https://images.unsplash.com/photo-error-broken-404-notfound-path' 
                            : selectedProduct.image}
                          alt={selectedProduct.name}
                          className="object-cover w-full h-full"
                          referrerPolicy="no-referrer"
                        />
                      </div>

                      {/* Right: details info */}
                      <div className="space-y-4 flex flex-col justify-between">
                        <div className="space-y-2 text-xs">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">{selectedProduct.brand}</span>
                          <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 leading-tight" id="product_details_name_header">{selectedProduct.name}</h2>
                          
                          {/* Stars */}
                          <div className="flex items-center space-x-1 text-xs">
                            <div className="flex items-center">
                              {[1, 2, 3, 4, 5].map(st => {
                                const isFilled = isBugActive('BUG-DET-003') ? true : st <= Math.round(selectedProduct.rating);
                                return (
                                  <Star
                                    key={st}
                                    className={`h-4 w-4 ${isFilled ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
                                  />
                                );
                              })}
                            </div>
                            <span className="font-bold text-slate-600">({isBugActive('BUG-DET-003') ? '5.0' : selectedProduct.rating} / 5.0 Rating)</span>
                          </div>

                          <div className="border-t border-b border-slate-100 py-3 my-3">
                            {selectedProduct.discount > 0 ? (
                              <div className="space-y-1">
                                <div className="flex items-baseline space-x-2">
                                  <span className="text-2xl font-extrabold text-slate-800">
                                    ${(selectedProduct.price * (1 - selectedProduct.discount / 100)).toFixed(2)}
                                  </span>
                                  <span className="text-sm text-slate-400 line-through">${selectedProduct.price.toFixed(2)}</span>
                                </div>
                                <span className="text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 uppercase tracking-wider block w-max">
                                  Save {selectedProduct.discount}% instantly
                                </span>
                              </div>
                            ) : (
                              <span className="text-2xl font-extrabold text-slate-800">${selectedProduct.price.toFixed(2)}</span>
                            )}
                          </div>

                          <p className="text-slate-600 text-xs leading-relaxed">{selectedProduct.description}</p>
                          
                          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 pt-3 border-t border-slate-100 font-mono">
                            <div><strong>SKU String:</strong> {selectedProduct.sku}</div>
                            <div><strong>Warehouse Stock:</strong> {selectedProduct.stock === 0 || (isBugActive('BUG-DET-001') && selectedProduct.stock === 5) ? 'Out of stock' : `${selectedProduct.stock} units`}</div>
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-slate-100 pt-4">
                          <button
                            onClick={() => handleAddToCart(selectedProduct)}
                            disabled={selectedProduct.stock === 0 || (isBugActive('BUG-DET-001') && selectedProduct.stock === 5)}
                            className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:shadow-xs transition-shadow ${
                              (selectedProduct.stock === 0 || (isBugActive('BUG-DET-001') && selectedProduct.stock === 5))
                                ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed'
                                : 'bg-slate-800 hover:bg-slate-700 text-white'
                            }`}
                            id="add_to_cart_details_btn"
                          >
                            Add to Shopping Cart
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. SHOPPING CART PAGE */}
                {currentView === 'cart' && (
                  <CartPage
                    cartItems={cartItems}
                    products={products}
                    onUpdateQuantity={handleUpdateCartQty}
                    onRemoveItem={handleRemoveCartItem}
                    onProceedToCheckout={handleProceedToCheckout}
                    isDoubleShippingActive={isBugActive('BUG-CART-001')}
                    isNegativeQuantityActive={isBugActive('BUG-CART-002')}
                    isCompoundingCouponActive={isBugActive('BUG-CART-004')}
                  />
                )}

                {/* 4. WISHLIST PAGE */}
                {currentView === 'wishlist' && (
                  <WishlistPage
                    wishlistProducts={wishlistProducts}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onViewProductDetails={(p) => {
                      setSelectedProduct(p);
                      setCurrentView('details');
                    }}
                    isFirstItemDeletionGlitchActive={isBugActive('BUG-WISH-001')}
                  />
                )}

                {/* 5. CHECKOUT PAGE */}
                {currentView === 'checkout' && checkoutTotals && (
                  <CheckoutPage
                    user={currentUser}
                    address={currentAddress}
                    totals={checkoutTotals}
                    onOrderSuccess={(orderId) => {
                      alert(`Order Success!\nYour purchase Order ID: #${orderId} was logged successfully. View progress in Profile order history.`);
                      setCurrentView('profile');
                      loadInitialData(); // clears cart and logs past order
                    }}
                    isPincodeGlitchActive={isBugActive('BUG-CHK-001')}
                    isPhoneGlitchActive={isBugActive('BUG-CHK-002')}
                    isCvvGlitchActive={isBugActive('BUG-PAY-001')}
                  />
                )}

                {/* 6. USER PROFILE PAGE */}
                {currentView === 'profile' && currentUser && (
                  <ProfilePage
                    user={currentUser}
                    address={currentAddress}
                    onLogout={handleLogout}
                    isFutureDobGlitchActive={isBugActive('BUG-REG-001')}
                    isChangePassGlitchActive={isBugActive('BUG-PASS-001')}
                  />
                )}

                {/* 7. ADMIN DASHBOARD PANEL */}
                {currentView === 'admin' && (
                  <AdminPanel
                    categories={categories}
                    onRefreshProducts={loadInitialData}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* ================================================= */}
      {/* RIGHT COLUMN: MANUAL TESTING COMPANION WORKSPACE */}
      {/* ================================================= */}
      {isQaExpanded && (
        <div className="w-full md:w-[480px] lg:w-[560px] h-full shrink-0 flex flex-col bg-slate-900 shadow-2xl relative border-l border-slate-800 z-30">
          {/* Close Handle Overlay */}
          <button
            onClick={() => setIsQaExpanded(false)}
            className="absolute top-4 right-4 text-slate-500 hover:text-white font-bold text-sm cursor-pointer z-50 md:hidden"
          >
            ✕ Close QA
          </button>
          
          <QAWorkspace
            bugs={bugs}
            onToggleBug={handleToggleBug}
            onResetBugs={handleResetBugs}
            testCases={testCases}
            onUpdateTestCase={handleUpdateTestCase}
            onResetTestCases={handleResetTestCases}
            onResetAllData={handleResetAllData}
          />
        </div>
      )}

      {/* ================================================= */}
      {/* LOGIN MODAL OVERLAY */}
      {/* ================================================= */}
      {isLoginModalOpen && (
        <LoginModal
          categories={categories}
          onLoginSuccess={handleLoginSuccess}
          onClose={() => setIsLoginModalOpen(false)}
          isRememberedEmail={rememberedEmail}
          onSetRememberedEmail={setRememberedEmail}
          isRememberCheckboxBlocked={isBugActive('BUG-LGN-002')}
        />
      )}
    </div>
  );
}
