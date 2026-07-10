import React, { useState, useEffect } from 'react';
import { User as UserIcon, Calendar, Lock, Clipboard, ShieldAlert, CheckCircle, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { User, Order } from '../types';

interface ProfilePageProps {
  user: User;
  address: any;
  onLogout: () => void;
  // Bug States
  isFutureDobGlitchActive: boolean; // BUG-REG-001
  isChangePassGlitchActive: boolean; // BUG-PASS-001
}

export default function ProfilePage({
  user,
  address,
  onLogout,
  isFutureDobGlitchActive,
  isChangePassGlitchActive
}: ProfilePageProps) {
  const [profileTab, setProfileTab] = useState<'info' | 'password' | 'orders'>('info');

  // Profile forms state
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [dob, setDob] = useState(user.dob || '');
  const [gender, setGender] = useState(user.gender || 'Male');
  const [street, setStreet] = useState(address?.address || '');
  const [city, setCity] = useState(address?.city || '');
  const [state, setState] = useState(address?.state || '');
  const [pincode, setPincode] = useState(address?.pincode || '');

  // Password forms state
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');

  // Orders list state
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  // Fetch past orders for logged user
  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [profileTab]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg({ type: '', text: '' });

    // Client check DOB (Bug 3: lets users pick future dates)
    if (!isFutureDobGlitchActive && dob) {
      const dobDate = new Date(dob);
      const today = new Date();
      if (dobDate > today) {
        setFormMsg({ type: 'error', text: 'Date of Birth cannot be in the future.' });
        return;
      }
    }

    try {
      const res = await fetch('/api/profile/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName, lastName, email, phone, dob, gender,
          address: { address: street, city, state, pincode }
        })
      });

      if (res.ok) {
        setFormMsg({ type: 'success', text: 'Profile details updated successfully!' });
      } else {
        const errData = await res.json();
        setFormMsg({ type: 'error', text: errData.error || 'Failed to update profile.' });
      }
    } catch (err) {
      setFormMsg({ type: 'error', text: 'Network connection failure.' });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg({ type: '', text: '' });

    if (!currentPass || !newPass || !confirmNewPass) {
      setFormMsg({ type: 'error', text: 'All fields are required.' });
      return;
    }

    if (newPass !== confirmNewPass) {
      setFormMsg({ type: 'error', text: 'New Password and Confirm New Password do not match.' });
      return;
    }

    // Bug 19: Allow identical password update, or reject standard rules
    if (!isChangePassGlitchActive && currentPass === newPass) {
      setFormMsg({ type: 'error', text: 'New password cannot be identical to current password.' });
      return;
    }

    try {
      const res = await fetch('/api/profile/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: currentPass, newPassword: newPass })
      });

      if (res.ok) {
        setFormMsg({ type: 'success', text: 'Password updated successfully! Please re-authenticate if session expires.' });
        setCurrentPass('');
        setNewPass('');
        setConfirmNewPass('');
      } else {
        const errData = await res.json();
        setFormMsg({ type: 'error', text: errData.error || 'Failed to update password.' });
      }
    } catch (e) {
      setFormMsg({ type: 'error', text: 'Network connection error.' });
    }
  };

  const toggleOrderDetails = (orderId: number) => {
    setExpandedOrderId(expandedOrderId === orderId ? null : orderId);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6" id="profile_page_viewport">
      {/* Title */}
      <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6 flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <UserIcon className="h-6 w-6 text-slate-700" />
            Customer Account Workspace
          </h2>
          <p className="text-sm text-slate-500 mt-1">Manage physical addresses, alter passwords, and verify historic purchases.</p>
        </div>
        <button
          onClick={onLogout}
          className="px-3.5 py-1.5 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-bold cursor-pointer transition-colors"
          id="profile_logout_btn"
        >
          Sign Out / Logout
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-6 bg-slate-50 p-1 rounded-lg">
        <button
          onClick={() => {
            setProfileTab('info');
            setFormMsg({ type: '', text: '' });
          }}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            profileTab === 'info' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserIcon className="h-4 w-4" />
          Update details
        </button>
        <button
          onClick={() => {
            setProfileTab('password');
            setFormMsg({ type: '', text: '' });
          }}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            profileTab === 'password' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
          id="profile_tab_password_btn"
        >
          <Lock className="h-4 w-4" />
          Alter Password
        </button>
        <button
          onClick={() => {
            setProfileTab('orders');
            setFormMsg({ type: '', text: '' });
          }}
          className={`flex-1 py-2.5 px-4 text-center text-xs font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
            profileTab === 'orders' ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clipboard className="h-4 w-4" />
          Historic Purchases ({orders.length})
        </button>
      </div>

      {formMsg.text && (
        <div className={`p-3 rounded-xl text-xs flex items-center gap-2 border mb-5 ${
          formMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-700 border-rose-100'
        }`}>
          {formMsg.type === 'success' ? <CheckCircle className="h-4.5 w-4.5 shrink-0" /> : <ShieldAlert className="h-4.5 w-4.5 shrink-0" />}
          <span id="profile_form_msg">{formMsg.text}</span>
        </div>
      )}

      {/* ================================================= */}
      {/* UPDATE INFO TAB */}
      {/* ================================================= */}
      {profileTab === 'info' && (
        <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">First Name</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Last Name</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Email Address (Login ID)</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Phone Number</label>
              <input
                type="text"
                required
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Date of Birth</label>
              <input
                type="date"
                required
                value={dob}
                onChange={e => setDob(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 cursor-pointer"
                id="profile_dob_input"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Gender</label>
              <select
                value={gender}
                onChange={e => setGender(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-800 cursor-pointer font-semibold"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Delivery Address Details */}
          <div className="border-t border-slate-100 pt-4 mt-2">
            <h3 className="font-bold text-slate-800 text-sm mb-3">Permanent Shipping Coordinates</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-slate-500 mb-1">Street Address</label>
                <input
                  type="text"
                  required
                  placeholder="Street name, suite, house number"
                  value={street}
                  onChange={e => setStreet(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={e => setState(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Zip / Pincode</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={e => setPincode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg cursor-pointer"
          >
            Save Profile Details
          </button>
        </form>
      )}

      {/* ================================================= */}
      {/* ALTER PASSWORD TAB */}
      {/* ================================================= */}
      {profileTab === 'password' && (
        <form onSubmit={handleChangePassword} className="space-y-4 text-xs max-w-sm">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Current Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={currentPass}
              onChange={e => setCurrentPass(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              id="profile_current_password_input"
            />
          </div>

          <div>
            <label className="block text-slate-500 font-semibold mb-1">New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPass}
              onChange={e => setNewPass(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              id="profile_new_password_input"
            />
          </div>

          <div>
            <label className="block text-slate-500 font-semibold mb-1">Confirm New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmNewPass}
              onChange={e => setConfirmNewPass(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800"
              id="profile_confirm_password_input"
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg cursor-pointer"
            id="profile_change_password_submit_btn"
          >
            Altered Password Reset
          </button>
        </form>
      )}

      {/* ================================================= */}
      {/* ORDER HISTORY TAB */}
      {/* ================================================= */}
      {profileTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="py-12 text-center text-slate-400 border border-dashed rounded-xl bg-slate-50/20">
              <Clock className="h-8 w-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-700">No purchase records registered</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Place an order in the store catalog to initialize histories.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map(order => {
                const isExpanded = expandedOrderId === order.id;

                return (
                  <div 
                    key={order.id} 
                    className="border border-slate-200 rounded-xl overflow-hidden text-xs"
                    id={`order_receipt_row_${order.id}`}
                  >
                    {/* Collapsible Header */}
                    <div 
                      onClick={() => toggleOrderDetails(order.id)}
                      className="p-4 bg-slate-50 hover:bg-slate-100/60 cursor-pointer flex justify-between items-center flex-wrap gap-2 transition-all select-none"
                    >
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-800">Order ID: #{order.id}</span>
                        <div className="text-slate-400 text-[10px] flex items-center gap-1.5">
                          <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>Method: {order.paymentMethod}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 shrink-0">
                        <span className="font-extrabold text-slate-800">${order.total}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                          order.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {order.status}
                        </span>
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                      </div>
                    </div>

                    {/* Collapsed Body Details */}
                    {isExpanded && (
                      <div className="p-4 bg-white border-t border-slate-100 space-y-3 text-slate-600">
                        <span className="font-bold text-slate-700 block uppercase tracking-wide text-[10px]">Purchased Items</span>
                        
                        <div className="divide-y divide-slate-100 border rounded-lg overflow-hidden bg-slate-50/50">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="p-2.5 flex justify-between items-center text-[11px]">
                              <div>
                                <span className="font-bold text-slate-850 block">{it.name}</span>
                                <span className="text-slate-400 text-[10px] block mt-0.5">Quantity: {it.quantity} • SKU: {it.sku}</span>
                              </div>
                              <span className="font-extrabold text-slate-800">${(it.priceAtPurchase * it.quantity).toFixed(2)}</span>
                            </div>
                          ))}
                        </div>

                        {/* Shipping Coordinate Card */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] pt-2 border-t border-slate-100">
                          <div>
                            <span className="font-bold text-slate-700 block uppercase tracking-wide text-[10px]">Shipping Address</span>
                            <p className="mt-1 text-slate-500 font-medium leading-relaxed">
                              {order.shippingAddress.firstName} {order.shippingAddress.lastName}<br />
                              {order.shippingAddress.address}<br />
                              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}<br />
                              Phone: {order.shippingAddress.phone}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
