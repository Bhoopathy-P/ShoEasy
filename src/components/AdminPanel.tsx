import React, { useState, useEffect } from 'react';
import { LayoutDashboard, ShoppingBag, Users, ClipboardList, TrendingUp, AlertCircle, Plus, Edit, Trash2, Check, RefreshCw } from 'lucide-react';
import { Product, User, Order, Category } from '../types';

interface AdminPanelProps {
  categories: Category[];
  onRefreshProducts: () => void;
}

export default function AdminPanel({ categories, onRefreshProducts }: AdminPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'metrics' | 'products' | 'users' | 'orders'>('metrics');
  const [metrics, setMetrics] = useState<any>(null);
  const [salesTrend, setSalesTrend] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Search/Filters
  const [prodSearch, setProdSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');

  // Form modals state
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // 1. Fetch metrics
      const metricRes = await fetch('/api/admin/metrics');
      if (metricRes.ok) {
        const data = await metricRes.json();
        setMetrics(data.metrics);
        setSalesTrend(data.salesByMonth);
      }

      // 2. Fetch products
      const prodRes = await fetch('/api/products?limit=100');
      if (prodRes.ok) {
        const data = await prodRes.json();
        setProducts(data.products);
      }

      // 3. Fetch users
      const userRes = await fetch('/api/admin/users');
      if (userRes.ok) {
        const data = await userRes.json();
        setUsers(data);
      }

      // 4. Fetch orders
      const orderRes = await fetch('/api/admin/orders');
      if (orderRes.ok) {
        const data = await orderRes.json();
        setOrders(data);
      }
    } catch (e) {
      console.error('Error fetching admin data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [activeSubTab]);

  const handleDeleteProduct = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert('Product deleted successfully!');
        fetchAdminData();
        onRefreshProducts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (!confirm('Are you sure you want to delete this user? This triggers cascaded cart deletions unless BUG-ADM-004 is active!')) return;
    try {
      const res = await fetch(`/api/admin/users/${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert('User deleted successfully!');
        fetchAdminData();
      } else {
        // Bug 29: In User Management, deleting a user account might trigger crashes
        const errorText = await res.text();
        alert(`API Error Triggered (For QA Debugging):\n${errorText}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const res = await fetch('/api/admin/orders/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status })
      });
      if (res.ok) {
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    try {
      const res = await fetch('/api/admin/products/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingProduct)
      });

      if (res.ok) {
        alert('Product saved successfully!');
        setIsProductModalOpen(false);
        setEditingProduct(null);
        fetchAdminData();
        onRefreshProducts();
      } else {
        const data = await res.json();
        alert(`Save Error: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Filter products locally for search
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(prodSearch.toLowerCase()) ||
    p.brand.toLowerCase().includes(prodSearch.toLowerCase()) ||
    p.sku.toLowerCase().includes(prodSearch.toLowerCase())
  );

  // Filter users locally
  const filteredUsers = users.filter(u => 
    `${u.firstName} ${u.lastName}`.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  // Filter orders locally
  const filteredOrders = orders.filter(o => 
    String(o.id).includes(orderSearch) ||
    o.paymentMethod.toLowerCase().includes(orderSearch.toLowerCase()) ||
    o.status.toLowerCase().includes(orderSearch.toLowerCase())
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6" id="admin_dashboard_panel">
      {/* Admin Title Bar */}
      <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6 flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-slate-700" />
            Admin Operations Console
          </h2>
          <p className="text-sm text-slate-500 mt-1">Configure catalog products, inspect customer orders, and manage platform users.</p>
        </div>
        <button 
          onClick={fetchAdminData}
          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </div>

      {/* Admin Tabs */}
      <div className="flex border-b border-slate-200 mb-6 bg-slate-50/50 p-1 rounded-lg">
        <button
          onClick={() => setActiveSubTab('metrics')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'metrics' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Sales & Reports
        </button>
        <button
          onClick={() => setActiveSubTab('products')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'products' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          Manage Products
        </button>
        <button
          onClick={() => setActiveSubTab('users')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'users' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          Manage Users
        </button>
        <button
          onClick={() => setActiveSubTab('orders')}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            activeSubTab === 'orders' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Manage Orders
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400 font-medium">Loading panel operations data...</div>
      ) : (
        <div>
          {/* TAB 1: METRICS & REVENUE REPORTS */}
          {activeSubTab === 'metrics' && metrics && (
            <div className="space-y-6">
              {/* Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex items-center space-x-4">
                  <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs font-semibold block uppercase tracking-wide">Total Sales Revenue</span>
                    <span className="text-2xl font-bold text-slate-800" id="admin_sales_total_display">${metrics.totalSales}</span>
                    <span className="text-[10px] text-amber-500 font-bold block mt-0.5">* subject to BUG-ADM-001 (original price vs paid)</span>
                  </div>
                </div>

                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex items-center space-x-4">
                  <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs font-semibold block uppercase tracking-wide">Registered Users</span>
                    <span className="text-2xl font-bold text-slate-800">{metrics.totalUsers}</span>
                  </div>
                </div>

                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex items-center space-x-4">
                  <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
                    <ShoppingBag className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs font-semibold block uppercase tracking-wide">Products In Catalog</span>
                    <span className="text-2xl font-bold text-slate-800">{metrics.totalProducts}</span>
                  </div>
                </div>

                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 flex items-center space-x-4">
                  <div className={`p-3 rounded-lg ${metrics.lowStockCount > 0 ? 'bg-rose-50 text-rose-600 animate-pulse' : 'bg-slate-50 text-slate-600'}`}>
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <div>
                    <span className="text-slate-500 text-xs font-semibold block uppercase tracking-wide">Low Stock Warnings</span>
                    <span className="text-2xl font-bold text-slate-800">{metrics.lowStockCount}</span>
                  </div>
                </div>
              </div>

              {/* Monthly Trend List */}
              <div className="border border-slate-200 rounded-xl p-4">
                <h3 className="font-bold text-slate-800 text-sm mb-3">Simulation Sales Performance Chart</h3>
                <div className="space-y-3">
                  {salesTrend.map((item, idx) => (
                    <div key={idx} className="flex items-center text-xs">
                      <span className="w-10 font-bold text-slate-600">{item.month}</span>
                      <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden mx-3">
                        <div 
                          className="bg-slate-700 h-full rounded-full"
                          style={{ width: `${Math.min(100, (item.sales / 15000) * 100)}%` }}
                        />
                      </div>
                      <span className="w-16 text-right font-semibold text-slate-800">${item.sales}</span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-slate-400 mt-4 italic">* Demonstrates monthly sales metrics based on active order completions in current database sessions.</p>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCT MANAGEMENT CRUD */}
          {activeSubTab === 'products' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Search SKU, Name, Brand..."
                  value={prodSearch}
                  onChange={e => setProdSearch(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-3.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-slate-500 w-full sm:w-64"
                />
                <button
                  onClick={() => {
                    setEditingProduct({
                      name: '',
                      price: 0,
                      discount: 0,
                      rating: 5.0,
                      stock: 10,
                      description: '',
                      categoryId: 1,
                      brand: '',
                      sku: `ELEC-NEW-${Math.floor(Math.random() * 900) + 100}`
                    });
                    setIsProductModalOpen(true);
                  }}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add New Product
                </button>
              </div>

              {/* Products Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-3">SKU</th>
                      <th className="p-3">Product Name</th>
                      <th className="p-3">Brand</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Discount</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredProducts.map(p => (
                      <tr key={p.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono font-semibold text-slate-700">{p.sku}</td>
                        <td className="p-3 font-semibold text-slate-800">{p.name}</td>
                        <td className="p-3">{p.brand}</td>
                        <td className="p-3 font-bold text-slate-800">${p.price}</td>
                        <td className="p-3 text-rose-600 font-bold">{p.discount}%</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.stock === 0 ? 'bg-rose-100 text-rose-700' : p.stock <= 5 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {p.stock} units
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1.5 shrink-0">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setIsProductModalOpen(true);
                            }}
                            className="p-1 border border-slate-200 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                            title="Edit"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: USER MANAGEMENT */}
          {activeSubTab === 'users' && (
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Search email, name..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-slate-500 w-full sm:w-64"
              />

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-3">User ID</th>
                      <th className="p-3">Name</th>
                      <th className="p-3">Email Address</th>
                      <th className="p-3">Phone</th>
                      <th className="p-3">Role</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono text-slate-500">#{u.id}</td>
                        <td className="p-3 font-semibold text-slate-800">{u.firstName} {u.lastName}</td>
                        <td className="p-3 font-mono">{u.email}</td>
                        <td className="p-3">{u.phone}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.role === 'admin' ? 'bg-purple-100 text-purple-700 border border-purple-200/40' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {u.role.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {u.role !== 'admin' && (
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              className="p-1 border border-slate-200 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Delete Account"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: ORDER MANAGEMENT */}
          {activeSubTab === 'orders' && (
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Search Order ID, Status, Method..."
                value={orderSearch}
                onChange={e => setOrderSearch(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-slate-500 w-full sm:w-64"
              />

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-3">Order ID</th>
                      <th className="p-3">User ID</th>
                      <th className="p-3">Payment Method</th>
                      <th className="p-3">Total Charged</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Update Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map(o => (
                      <tr key={o.id} className="hover:bg-slate-50/50">
                        <td className="p-3 font-mono font-bold text-slate-800">#{o.id}</td>
                        <td className="p-3 font-mono text-slate-500">#{o.userId}</td>
                        <td className="p-3">{o.paymentMethod}</td>
                        <td className="p-3 font-bold text-slate-800">${o.total}</td>
                        <td className="p-3">{new Date(o.createdAt).toLocaleDateString()}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            o.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                            o.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
                            o.status === 'Shipped' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {o.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <select
                            value={o.status}
                            onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                            className="bg-white border border-slate-200 rounded p-1 text-[11px] font-medium focus:outline-none cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CRUD Product Modal */}
      {isProductModalOpen && editingProduct && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-2.5 mb-4">
              {editingProduct.id ? 'Edit Product Details' : 'Add New Catalog Product'}
            </h3>
            
            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Product SKU*</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.sku}
                    onChange={e => setEditingProduct(prev => ({ ...prev, sku: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 font-mono focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Product Name*</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={e => setEditingProduct(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Price ($)*</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.price}
                    onChange={e => setEditingProduct(prev => ({ ...prev, price: Number(e.target.value) }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Discount (%)</label>
                  <input
                    type="number"
                    max="100"
                    min="0"
                    value={editingProduct.discount || 0}
                    onChange={e => setEditingProduct(prev => ({ ...prev, discount: Number(e.target.value) }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Stock*</label>
                  <input
                    type="number"
                    required
                    value={editingProduct.stock || 0}
                    onChange={e => setEditingProduct(prev => ({ ...prev, stock: Number(e.target.value) }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Brand*</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.brand}
                    onChange={e => setEditingProduct(prev => ({ ...prev, brand: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Category*</label>
                  <select
                    value={editingProduct.categoryId}
                    onChange={e => setEditingProduct(prev => ({ ...prev, categoryId: Number(e.target.value) }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400 cursor-pointer"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Image CDN URL</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/..."
                  value={editingProduct.image}
                  onChange={e => setEditingProduct(prev => ({ ...prev, image: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Description</label>
                <textarea
                  value={editingProduct.description || ''}
                  onChange={e => setEditingProduct(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full h-20 bg-slate-50 border border-slate-200 rounded p-2 text-slate-800 focus:outline-none focus:border-slate-400 resize-none"
                />
              </div>

              <div className="flex justify-end space-x-2 border-t border-slate-100 pt-3 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsProductModalOpen(false);
                    setEditingProduct(null);
                  }}
                  className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
