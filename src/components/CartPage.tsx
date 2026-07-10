import React, { useState } from 'react';
import { ShoppingCart, Trash2, ArrowRight, Tag, Info, AlertTriangle, Plus, Minus } from 'lucide-react';
import { CartItem, Product } from '../types';

interface CartPageProps {
  cartItems: CartItem[];
  products: Product[];
  onUpdateQuantity: (cartItemId: number, qty: number) => void;
  onRemoveItem: (cartItemId: number) => void;
  onProceedToCheckout: (totals: { subtotal: number; discount: number; shipping: number; total: number; appliedCoupon: string }) => void;
  // Bug States
  isDoubleShippingActive: boolean; // BUG-CART-001
  isNegativeQuantityActive: boolean; // BUG-CART-002
  isCompoundingCouponActive: boolean; // BUG-CART-004
}

export default function CartPage({
  cartItems,
  products,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  isDoubleShippingActive,
  isNegativeQuantityActive,
  isCompoundingCouponActive
}: CartPageProps) {
  const [couponInput, setCouponInput] = useState('');
  const [discountMultiplier, setDiscountMultiplier] = useState(0); // Compounds if Bug active!
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  // Map cart entries to product details
  const cartWithProducts = cartItems.map(item => {
    const product = products.find(p => p.id === item.productId);
    return {
      ...item,
      product
    };
  }).filter(item => item.product !== undefined) as (CartItem & { product: Product })[];

  // Subtotal calculation
  // Bug 15: accepts negative quantity, leading to negative values!
  const subtotal = cartWithProducts.reduce((sum, item) => {
    const qty = item.quantity;
    const unitPrice = item.product.price * (1 - item.product.discount / 100);
    return sum + (unitPrice * qty);
  }, 0);

  // Shipping calculation
  // Shipping is $10 flat for orders under $100. Over $100 is free!
  const shippingCharge = (subtotal > 0 && subtotal < 100) ? 10 : 0;

  // Coupon application logic
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');

    if (couponInput.trim().toUpperCase() === 'WELCOME10') {
      if (isCompoundingCouponActive) {
        // Compound: each click subtracts another 10% from original total
        const newMultiplier = discountMultiplier + 0.1;
        setDiscountMultiplier(newMultiplier);
        setAppliedCoupon('WELCOME10');
        setCouponSuccess(`Coupon applied! Compounded discount of ${Math.round(newMultiplier * 100)}% applied.`);
      } else {
        // Normal: only apply once
        if (appliedCoupon === 'WELCOME10') {
          setCouponError('Coupon "WELCOME10" is already applied.');
        } else {
          setDiscountMultiplier(0.1);
          setAppliedCoupon('WELCOME10');
          setCouponSuccess('Coupon "WELCOME10" applied! 10% discount subtracted.');
        }
      }
    } else {
      setCouponError('Invalid coupon code.');
    }
  };

  // Discount value
  const discountVal = subtotal * discountMultiplier;

  // Grand Total calculation
  // Bug 14: adds the shipping charge twice to the grand total calculation
  const totalShippingAdded = isDoubleShippingActive ? (shippingCharge * 2) : shippingCharge;
  const grandTotal = Math.max(0, subtotal - discountVal + totalShippingAdded);

  const handleProceed = () => {
    onProceedToCheckout({
      subtotal: Math.round(subtotal * 100) / 100,
      discount: Math.round(discountVal * 100) / 100,
      shipping: shippingCharge,
      total: Math.round(grandTotal * 100) / 100,
      appliedCoupon
    });
  };

  return (
    <div className="space-y-6" id="shopping_cart_viewport">
      <div className="flex items-center space-x-2">
        <ShoppingCart className="h-6 w-6 text-slate-700" />
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">Shopping Cart</h2>
      </div>

      {cartWithProducts.length === 0 ? (
        <div className="py-16 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/25">
          <ShoppingCart className="h-12 w-12 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">Your shopping cart is empty</p>
          <p className="text-xs text-slate-400 mt-1">Browse the store catalog and add items to your cart.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Cart Items List Column (2/3) */}
          <div className="lg:col-span-2 space-y-4">
            {cartWithProducts.map(item => {
              const unitPrice = item.product.price * (1 - item.product.discount / 100);
              const rowTotal = unitPrice * item.quantity;

              return (
                <div 
                  key={item.id} 
                  className="p-4 bg-white border border-slate-200 rounded-xl flex items-center space-x-4 hover:shadow-xs transition-shadow text-xs"
                  id={`cart_row_${item.id}`}
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-16 h-16 object-cover rounded-lg border bg-slate-50 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] text-slate-400 font-semibold">{item.product.brand}</span>
                    <h4 className="font-bold text-slate-800 leading-snug line-clamp-1">{item.product.name}</h4>
                    <span className="text-slate-500 font-bold block mt-1">${unitPrice.toFixed(2)} / unit</span>
                  </div>

                  {/* Quantity adjustment buttons */}
                  <div className="flex items-center space-x-1.5 bg-slate-100 rounded-lg p-1">
                    <button
                      onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                      className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded cursor-pointer"
                      title="Decrease quantity"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    
                    {/* Input allows entering negative value if Bug active */}
                    <input
                      type={isNegativeQuantityActive ? 'text' : 'number'}
                      value={item.quantity}
                      onChange={(e) => {
                        const val = e.target.value;
                        const numVal = Number(val);
                        if (!isNaN(numVal)) {
                          onUpdateQuantity(item.id, numVal);
                        }
                      }}
                      className="w-8 text-center bg-transparent border-none text-xs font-bold text-slate-800 focus:outline-none"
                    />

                    <button
                      onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                      className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded cursor-pointer"
                      title="Increase quantity"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-extrabold text-slate-800 block">${rowTotal.toFixed(2)}</span>
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="text-slate-400 hover:text-rose-500 p-1 rounded mt-1 cursor-pointer"
                      title="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cart Summary Sidebar (1/3) */}
          <div className="space-y-4">
            <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 text-xs">
              <h3 className="font-bold text-slate-800 text-sm border-b border-slate-100 pb-2.5">Order Summary</h3>

              {/* Coupon input */}
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label className="block text-slate-500 font-semibold">Do you have a coupon?</label>
                <div className="flex space-x-1.5">
                  <input
                    type="text"
                    placeholder="e.g. WELCOME10"
                    value={couponInput}
                    onChange={e => setCouponInput(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 uppercase focus:outline-none focus:border-slate-400"
                    id="coupon_code_input"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-bold flex items-center gap-1 cursor-pointer text-xs"
                    id="apply_coupon_btn"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    Apply
                  </button>
                </div>
                {couponError && <span className="text-rose-600 block text-[10px]" id="err_coupon_code">{couponError}</span>}
                {couponSuccess && <span className="text-emerald-600 block text-[10px]" id="success_coupon_code">{couponSuccess}</span>}
              </form>

              {/* Totals Table */}
              <div className="divide-y divide-slate-100 space-y-2.5 pt-2">
                <div className="flex justify-between items-center text-slate-600 pt-2.5">
                  <span>Cart Subtotal:</span>
                  <span className="font-bold text-slate-800">${subtotal.toFixed(2)}</span>
                </div>

                {discountVal > 0 && (
                  <div className="flex justify-between items-center text-rose-600 pt-2.5">
                    <span>Coupon Discount ({Math.round(discountMultiplier * 100)}%):</span>
                    <span className="font-bold">-${discountVal.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center text-slate-600 pt-2.5">
                  <span>Shipping Charge:</span>
                  {shippingCharge === 0 ? (
                    <span className="text-emerald-600 font-extrabold uppercase text-[10px]">Free Shipping</span>
                  ) : (
                    <span className="font-bold text-slate-800">${shippingCharge.toFixed(2)}</span>
                  )}
                </div>

                {isDoubleShippingActive && shippingCharge > 0 && (
                  <div className="p-2 bg-rose-50 border border-rose-100 rounded-lg text-rose-700 text-[10px] mt-1.5">
                    <strong>* Bug Trace (BUG-CART-001):</strong> Double shipping charge added to Grand Total calculation. Paid total is overcharged by ${shippingCharge}.
                  </div>
                )}

                <div className="flex justify-between items-center pt-3 text-sm">
                  <span className="font-bold text-slate-800">Grand Total:</span>
                  <span className="text-base font-extrabold text-slate-800" id="cart_grand_total_display">${grandTotal.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handleProceed}
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:shadow-xs transition-shadow"
                id="proceed_checkout_btn"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-[10px] text-slate-500 space-y-1">
              <span className="font-bold text-slate-700 block uppercase tracking-wide">Testing References</span>
              <div className="flex items-start gap-1">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />
                <span>Under business rules, subtotal under $100 incurs $10.00 shipping. Apply WELCOME10 coupon to assert discount deductions. Verify negative integers inputs to validate arithmetic boundaries.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
