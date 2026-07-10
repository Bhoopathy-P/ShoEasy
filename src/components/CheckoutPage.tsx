import React, { useState } from 'react';
import { CreditCard, MapPin, Phone, Building, QrCode, ClipboardList, Info, AlertCircle, ShoppingBag } from 'lucide-react';

interface CheckoutPageProps {
  user: any;
  address: any;
  totals: {
    subtotal: number;
    discount: number;
    shipping: number;
    total: number;
    appliedCoupon: string;
  };
  onOrderSuccess: (orderId: number) => void;
  // Bug States
  isPincodeGlitchActive: boolean; // BUG-REG-002 / BUG-CHK-001
  isPhoneGlitchActive: boolean; // BUG-REG-003 / BUG-CHK-002
  isCvvGlitchActive: boolean; // BUG-PAY-001
}

export default function CheckoutPage({
  user,
  address,
  totals,
  onOrderSuccess,
  isPincodeGlitchActive,
  isPhoneGlitchActive,
  isCvvGlitchActive
}: CheckoutPageProps) {
  // Navigation states
  const [payMethod, setPayMethod] = useState<'cod' | 'card' | 'upi' | 'netbanking'>('cod');
  
  // Shipping input states (preloaded if user is logged in)
  const [shipForm, setShipForm] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    address: address?.address || '',
    city: address?.city || '',
    state: address?.state || '',
    pincode: address?.pincode || ''
  });

  // Credit Card input states
  const [cardForm, setCardForm] = useState({
    holder: '',
    number: '',
    expiry: '',
    cvv: ''
  });

  // Netbanking input states
  const [selectedBank, setSelectedBank] = useState('Chase Bank');

  // Validation States
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
  const [placingOrder, setPlacingOrder] = useState(false);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    const errors: { [key: string]: string } = {};

    // 1. Shipping address checks
    if (!shipForm.firstName) errors.firstName = 'First name is required.';
    if (!shipForm.lastName) errors.lastName = 'Last name is required.';
    if (!shipForm.address) errors.address = 'Street address is required.';
    if (!shipForm.city) errors.city = 'City is required.';
    if (!shipForm.state) errors.state = 'State is required.';

    // 2. Pin code checks (Bug 4 toggled)
    const pinRegex = /^\d+$/;
    if (!shipForm.pincode) {
      errors.pincode = 'Pincode is required.';
    } else if (!pinRegex.test(shipForm.pincode)) {
      errors.pincode = 'Pincode must contain integers only.';
    } else if (isPincodeGlitchActive) {
      // Bug 4: Rejects valid 6-digit pin code, only accepts 5 digits!
      if (shipForm.pincode.length === 6) {
        errors.pincode = 'Pincode Validation Bug (BUG-CHK-001): 6-digit pin codes are rejected. System only accepts 5-digit inputs when bug is active!';
      }
    } else {
      // Normal: Pin code must be 5 or 6 digits
      if (shipForm.pincode.length !== 5 && shipForm.pincode.length !== 6) {
        errors.pincode = 'Pincode must be exactly 5 or 6 digits.';
      }
    }

    // 3. Phone checks (Bug 5 toggled)
    if (!shipForm.phone) {
      errors.phone = 'Phone number is required.';
    } else if (isPhoneGlitchActive) {
      // Bug 5: Phone numbers under 10 digits are allowed, but exactly 10 digits gets rejected!
      if (shipForm.phone.length === 10) {
        errors.phone = 'Phone Number Validation Bug (BUG-CHK-002): 10-digit phone numbers are rejected! Enter a 9-digit number as a manual workaround.';
      }
    } else {
      // Normal: Phone must be exactly 10 digits
      if (shipForm.phone.length !== 10) {
        errors.phone = 'Phone number must be exactly 10 digits.';
      }
    }

    // 4. Payment CVV checks (Bug 18 toggled)
    if (payMethod === 'card') {
      if (!cardForm.holder) errors.holder = 'Cardholder name is required.';
      if (!cardForm.number || cardForm.number.length < 16) errors.number = 'Please enter a valid 16-digit card number.';
      if (!cardForm.expiry) errors.expiry = 'Expiry date (MM/YY) is required.';
      
      if (!cardForm.cvv) {
        errors.cvv = 'CVV code is required.';
      } else if (isCvvGlitchActive) {
        // Bug 18: Rejects standard 3-digit CVVs, demands 4 digits or crashes
        if (cardForm.cvv.length === 3) {
          errors.cvv = 'Payment Validation Bug (BUG-PAY-001): Standard 3-digit CVVs are rejected. Enter a 4-digit CVV as a testing bypass.';
        }
      } else {
        if (cardForm.cvv.length !== 3) {
          errors.cvv = 'CVV must be exactly 3 digits.';
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      // Scroll to error if needed
      return;
    }

    // Process order creation API
    setPlacingOrder(true);
    try {
      const payload = {
        shippingAddress: {
          firstName: shipForm.firstName,
          lastName: shipForm.lastName,
          phone: shipForm.phone,
          address: shipForm.address,
          city: shipForm.city,
          state: shipForm.state,
          pincode: shipForm.pincode
        },
        paymentMethod: payMethod.toUpperCase() === 'COD' ? 'CASH ON DELIVERY' : 
                       payMethod.toUpperCase() === 'CARD' ? 'CREDIT CARD' : 
                       payMethod.toUpperCase() === 'UPI' ? 'UPI PORTAL' : `NETBANKING (${selectedBank})`,
        totals
      };

      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const data = await res.json();
        onOrderSuccess(data.orderId);
      } else {
        const errData = await res.json();
        setValidationErrors({ global: errData.error || 'Failed to place order.' });
      }
    } catch (e) {
      setValidationErrors({ global: 'Network connection error during checkout.' });
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="space-y-6" id="checkout_page_viewport">
      <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
        <ClipboardList className="h-6 w-6 text-slate-700" />
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">Checkout Order Gateway</h2>
      </div>

      {validationErrors.global && (
        <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-100">
          <AlertCircle className="h-4.5 w-4.5" />
          <span>{validationErrors.global}</span>
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Shipping Form Coordinates (3/5) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
              <MapPin className="h-4.5 w-4.5 text-slate-500" />
              1. Delivery Addresses & Shipping
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">First Name*</label>
                <input
                  type="text"
                  required
                  value={shipForm.firstName}
                  onChange={e => setShipForm(prev => ({ ...prev, firstName: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
                />
                {validationErrors.firstName && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.firstName}</span>}
              </div>
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Last Name*</label>
                <input
                  type="text"
                  required
                  value={shipForm.lastName}
                  onChange={e => setShipForm(prev => ({ ...prev, lastName: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
                />
                {validationErrors.lastName && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.lastName}</span>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Phone Number*</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 9876543210"
                  value={shipForm.phone}
                  onChange={e => setShipForm(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
                />
                {validationErrors.phone && <span className="text-rose-600 block mt-1 text-[10px]" id="err_chk_phone">{validationErrors.phone}</span>}
              </div>
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Zip / Pincode*</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10001"
                  value={shipForm.pincode}
                  onChange={e => setShipForm(prev => ({ ...prev, pincode: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
                />
                {validationErrors.pincode && <span className="text-rose-600 block mt-1 text-[10px]" id="err_chk_pincode">{validationErrors.pincode}</span>}
              </div>
            </div>

            <div>
              <label className="block text-slate-500 font-semibold mb-1">Street Address*</label>
              <input
                type="text"
                required
                placeholder="123 Main Street, Apt 4B"
                value={shipForm.address}
                onChange={e => setShipForm(prev => ({ ...prev, address: e.target.value }))}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
              />
              {validationErrors.address && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.address}</span>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">City*</label>
                <input
                  type="text"
                  required
                  value={shipForm.city}
                  onChange={e => setShipForm(prev => ({ ...prev, city: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
                />
                {validationErrors.city && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.city}</span>}
              </div>
              <div>
                <label className="block text-slate-500 font-semibold mb-1">State*</label>
                <input
                  type="text"
                  required
                  value={shipForm.state}
                  onChange={e => setShipForm(prev => ({ ...prev, state: e.target.value }))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none"
                />
                {validationErrors.state && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.state}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Payment simulator side columns (2/5) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 bg-white border border-slate-200 rounded-xl space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 border-b border-slate-100 pb-2.5">
              <CreditCard className="h-4.5 w-4.5 text-slate-500" />
              2. Payment Simulator Gateways
            </h3>

            {/* Methods Selectors */}
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <button
                type="button"
                onClick={() => setPayMethod('cod')}
                className={`py-2 px-1.5 border rounded-lg text-center font-bold tracking-tight cursor-pointer ${
                  payMethod === 'cod' ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Cash on Delivery
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('card')}
                className={`py-2 px-1.5 border rounded-lg text-center font-bold tracking-tight cursor-pointer ${
                  payMethod === 'card' ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
                id="pay_method_card_btn"
              >
                Credit / Debit Card
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('upi')}
                className={`py-2 px-1.5 border rounded-lg text-center font-bold tracking-tight cursor-pointer ${
                  payMethod === 'upi' ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                UPI Code QR
              </button>
              <button
                type="button"
                onClick={() => setPayMethod('netbanking')}
                className={`py-2 px-1.5 border rounded-lg text-center font-bold tracking-tight cursor-pointer ${
                  payMethod === 'netbanking' ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Net Banking
              </button>
            </div>

            {/* Cash on Delivery Details */}
            {payMethod === 'cod' && (
              <div className="p-3 bg-slate-50 border rounded-lg text-slate-600">
                <span className="font-bold text-slate-800 block mb-0.5">Cash On Delivery</span>
                No advanced charges. Complete settlement occurs during parcel receipt at the delivery shipping address.
              </div>
            )}

            {/* Credit Card Forms */}
            {payMethod === 'card' && (
              <div className="space-y-3 p-3.5 bg-slate-50 border rounded-lg">
                <div>
                  <label className="block text-slate-500 font-semibold mb-0.5">Cardholder Name*</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={cardForm.holder}
                    onChange={e => setCardForm(prev => ({ ...prev, holder: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-850"
                  />
                  {validationErrors.holder && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.holder}</span>}
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-0.5">16-Digit Card Number*</label>
                  <input
                    type="text"
                    placeholder="1234 5678 9876 5432"
                    maxLength={16}
                    value={cardForm.number}
                    onChange={e => setCardForm(prev => ({ ...prev, number: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-850 font-mono"
                  />
                  {validationErrors.number && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.number}</span>}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">Expiry MM/YY*</label>
                    <input
                      type="text"
                      placeholder="12/29"
                      value={cardForm.expiry}
                      onChange={e => setCardForm(prev => ({ ...prev, expiry: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-850"
                    />
                    {validationErrors.expiry && <span className="text-rose-600 block mt-1 text-[10px]">{validationErrors.expiry}</span>}
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-0.5">CVV/CVC Code*</label>
                    <input
                      type="password"
                      placeholder="•••"
                      maxLength={4}
                      value={cardForm.cvv}
                      onChange={e => setCardForm(prev => ({ ...prev, cvv: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-850 font-mono"
                      id="payment_cvv_input"
                    />
                    {validationErrors.cvv && <span className="text-rose-600 block mt-1 text-[10px]" id="err_payment_cvv">{validationErrors.cvv}</span>}
                  </div>
                </div>
              </div>
            )}

            {/* UPI Static QR Code */}
            {payMethod === 'upi' && (
              <div className="p-3.5 bg-slate-50 border rounded-lg text-center space-y-2">
                <span className="font-bold text-slate-800 block text-xs">Scan UPI QR Code</span>
                <div className="bg-white border rounded-lg p-2.5 w-32 h-32 mx-auto flex items-center justify-center">
                  <QrCode className="h-28 w-28 text-slate-800" />
                </div>
                <span className="text-[10px] text-slate-400 block italic">Simulates dynamic instant wallet scanning for Google Pay, Apple Pay, PhonePe, or BHIM UPI apps.</span>
              </div>
            )}

            {/* Netbanking bank selections */}
            {payMethod === 'netbanking' && (
              <div className="p-3 bg-slate-50 border rounded-lg space-y-2">
                <label className="block text-slate-500 font-semibold">Select Net Banking Institute</label>
                <select
                  value={selectedBank}
                  onChange={e => setSelectedBank(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded p-1.5 font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  <option value="Chase Bank">Chase Bank</option>
                  <option value="Bank of America">Bank of America</option>
                  <option value="Wells Fargo">Wells Fargo</option>
                  <option value="CitiBank">CitiBank</option>
                  <option value="PNC Financial">PNC Financial</option>
                </select>
              </div>
            )}

            {/* Checkout Pricing Recap */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs text-slate-600 py-1">
                <span>Items Subtotal:</span>
                <span className="font-bold text-slate-800">${totals.subtotal.toFixed(2)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between items-center text-xs text-rose-600 py-1">
                  <span>Discount Applied:</span>
                  <span className="font-bold">-${totals.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs text-slate-600 py-1">
                <span>Shipping Fee:</span>
                <span className="font-bold text-slate-800">${totals.shipping === 0 ? 'FREE' : `$${totals.shipping.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-bold text-slate-800 border-t border-slate-150 pt-2 mt-1">
                <span>Final Billing Total:</span>
                <span className="text-base text-slate-900" id="checkout_final_total_display">${totals.total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placingOrder}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
              id="submit_checkout_order_btn"
            >
              {placingOrder ? 'Validating checkout...' : 'Submit Order & Pay'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
