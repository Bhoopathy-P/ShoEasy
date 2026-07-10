import React, { useState } from 'react';
import { Mail, Lock, User, Phone, MapPin, Calendar, HelpCircle, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Category } from '../types';

interface LoginModalProps {
  categories: Category[];
  onLoginSuccess: (user: any, address: any) => void;
  onClose: () => void;
  isRememberedEmail?: string;
  onSetRememberedEmail: (email: string) => void;
  isRememberCheckboxBlocked: boolean; // BUG-LOGIN-002
}

export default function LoginModal({
  categories,
  onLoginSuccess,
  onClose,
  isRememberedEmail = '',
  onSetRememberedEmail,
  isRememberCheckboxBlocked
}: LoginModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');

  // Input states: Login
  const [loginEmail, setLoginEmail] = useState(isRememberedEmail);
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Input states: Registration
  const [regForm, setRegForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    gender: 'Male',
    dob: '',
    address: '',
    city: '',
    state: '',
    pincode: ''
  });

  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});
    
    // Client-side required fields check
    const errors: { [key: string]: string } = {};
    if (!loginEmail) errors.loginEmail = 'Email is required.';
    if (!loginPassword) errors.loginPassword = 'Password is required.';
    
    // Simple regex
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (loginEmail && !emailPattern.test(loginEmail)) {
      errors.loginEmail = 'Please enter a valid email address.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });

      if (res.ok) {
        const data = await res.json();
        // Remember me logic
        if (rememberMe) {
          onSetRememberedEmail(loginEmail);
        } else {
          onSetRememberedEmail('');
        }
        onLoginSuccess(data.user, data.address);
        onClose();
      } else {
        const errorData = await res.json();
        setValidationErrors({ global: errorData.error || 'Login failed.' });
      }
    } catch (err) {
      setValidationErrors({ global: 'Network connection failure.' });
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm)
      });

      if (res.ok) {
        alert('Registration successful! Please log in.');
        setAuthMode('login');
        setLoginEmail(regForm.email);
        setLoginPassword(regForm.password);
      } else {
        const errData = await res.json();
        // Set individual validations if server returns them, or global
        if (errData.error.includes('Email')) {
          setValidationErrors({ regEmail: errData.error });
        } else if (errData.error.includes('Password')) {
          setValidationErrors({ regConfirmPassword: errData.error });
        } else if (errData.error.includes('Phone')) {
          setValidationErrors({ regPhone: errData.error });
        } else if (errData.error.includes('Birth')) {
          setValidationErrors({ regDob: errData.error });
        } else {
          setValidationErrors({ regGlobal: errData.error });
        }
      }
    } catch (err) {
      setValidationErrors({ regGlobal: 'Failed to connect to authentication server.' });
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Security Notice (Mock Service):\nForgot password instructions sent successfully! Please check your spam folder.');
    setAuthMode('login');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto" id="authentication_modal_overlay">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-150 max-w-lg w-full p-6 md:p-8 relative">
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
        >
          ✕
        </button>

        {/* ================================================= */}
        {/* LOGIN FORM */}
        {/* ================================================= */}
        {authMode === 'login' && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-slate-800 tracking-tight">Welcome to ShopEasy</h3>
              <p className="text-sm text-slate-500 mt-1">Sign in to your customer dashboard to place orders.</p>
            </div>

            {validationErrors.global && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-100">
                <AlertCircle className="h-4.5 w-4.5" />
                <span>{validationErrors.global}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="john.doe@gmail.com"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                {validationErrors.loginEmail && (
                  <span className="text-rose-600 block mt-1 text-[11px]" id="err_login_email">{validationErrors.loginEmail}</span>
                )}
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-slate-600 font-semibold">Password</label>
                  <button
                    type="button"
                    onClick={() => setAuthMode('forgot')}
                    className="text-slate-500 hover:text-slate-700 font-medium text-[11px] cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-9 py-2.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
                {validationErrors.loginPassword && (
                  <span className="text-rose-600 block mt-1 text-[11px]" id="err_login_password">{validationErrors.loginPassword}</span>
                )}
              </div>

              {/* Remember me & checkbox overlays */}
              <div className="flex justify-between items-center py-1">
                <div className="flex items-center relative">
                  {/* BUG-LOGIN-002: Click blocker layer */}
                  {isRememberCheckboxBlocked && (
                    <div 
                      className="absolute inset-0 bg-transparent w-5 h-5 z-20 cursor-default" 
                      title="Checkbox layered beneath other element"
                      onClick={() => alert('Validation Bug Trace: Remember me checkbox is unclickable directly due to overlapping elements! Clicking the label text works as a workaround.')}
                    />
                  )}
                  <input
                    type="checkbox"
                    id="remember_me_checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="h-4 w-4 text-slate-700 rounded border-slate-300 focus:ring-slate-500 cursor-pointer"
                  />
                  <label htmlFor="remember_me_checkbox" className="ml-2 text-slate-600 font-medium select-none cursor-pointer">
                    Remember Me
                  </label>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Login
              </button>
            </form>

            <div className="text-center border-t border-slate-100 pt-4 text-xs">
              <span className="text-slate-500">New to ShopEasy?</span>
              <button
                onClick={() => {
                  setAuthMode('register');
                  setValidationErrors({});
                }}
                className="ml-1.5 text-slate-800 hover:text-slate-900 font-bold hover:underline cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </div>
        )}

        {/* ================================================= */}
        {/* REGISTRATION FORM */}
        {/* ================================================= */}
        {authMode === 'register' && (
          <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
            <div className="text-center">
              <h3 className="text-xl font-bold text-slate-800 tracking-tight">Register Customer Account</h3>
              <p className="text-xs text-slate-500 mt-1">All fields are validated for real-world compliance.</p>
            </div>

            {validationErrors.regGlobal && (
              <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-100">
                <AlertCircle className="h-4.5 w-4.5" />
                <span>{validationErrors.regGlobal}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">First Name*</label>
                  <input
                    type="text"
                    required
                    placeholder="John"
                    value={regForm.firstName}
                    onChange={e => setRegForm(prev => ({ ...prev, firstName: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Last Name*</label>
                  <input
                    type="text"
                    required
                    placeholder="Doe"
                    value={regForm.lastName}
                    onChange={e => setRegForm(prev => ({ ...prev, lastName: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Email address*</label>
                  <input
                    type="email"
                    required
                    placeholder="john.doe@gmail.com"
                    value={regForm.email}
                    onChange={e => setRegForm(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                  {validationErrors.regEmail && (
                    <span className="text-rose-600 block mt-1 text-[10px]" id="err_reg_email">{validationErrors.regEmail}</span>
                  )}
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Phone Number*</label>
                  <input
                    type="text"
                    required
                    placeholder="9876543210"
                    value={regForm.phone}
                    onChange={e => setRegForm(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                  {validationErrors.regPhone && (
                    <span className="text-rose-600 block mt-1 text-[10px]" id="err_reg_phone">{validationErrors.regPhone}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Password*</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={regForm.password}
                    onChange={e => setRegForm(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Confirm Password*</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={regForm.confirmPassword}
                    onChange={e => setRegForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                  {validationErrors.regConfirmPassword && (
                    <span className="text-rose-600 block mt-1 text-[10px]" id="err_reg_confirm">{validationErrors.regConfirmPassword}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Gender*</label>
                  <select
                    value={regForm.gender}
                    onChange={e => setRegForm(prev => ({ ...prev, gender: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400 cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Date of Birth*</label>
                  <input
                    type="date"
                    required
                    value={regForm.dob}
                    onChange={e => setRegForm(prev => ({ ...prev, dob: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400 cursor-pointer"
                  />
                  {validationErrors.regDob && (
                    <span className="text-rose-600 block mt-1 text-[10px]" id="err_reg_dob">{validationErrors.regDob}</span>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-2.5 mt-2">
                <span className="font-bold text-slate-700 block mb-1.5 uppercase tracking-wide text-[10px]">Delivery Address (Default)</span>
                
                <div className="space-y-2">
                  <div>
                    <label className="block text-slate-500 mb-0.5">Street Address</label>
                    <input
                      type="text"
                      placeholder="123 Main St, Apt 4B"
                      value={regForm.address}
                      onChange={e => setRegForm(prev => ({ ...prev, address: e.target.value }))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-slate-500 mb-0.5">City</label>
                      <input
                        type="text"
                        placeholder="New York"
                        value={regForm.city}
                        onChange={e => setRegForm(prev => ({ ...prev, city: e.target.value }))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-0.5">State</label>
                      <input
                        type="text"
                        placeholder="NY"
                        value={regForm.state}
                        onChange={e => setRegForm(prev => ({ ...prev, state: e.target.value }))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-0.5">Zipcode</label>
                      <input
                        type="text"
                        placeholder="10001"
                        value={regForm.pincode}
                        onChange={e => setRegForm(prev => ({ ...prev, pincode: e.target.value }))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors cursor-pointer mt-2"
              >
                Register
              </button>
            </form>

            <div className="text-center border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-500">Already registered?</span>
              <button
                onClick={() => {
                  setAuthMode('login');
                  setValidationErrors({});
                }}
                className="ml-1.5 text-slate-800 hover:text-slate-900 font-bold hover:underline cursor-pointer"
              >
                Login
              </button>
            </div>
          </div>
        )}

        {/* ================================================= */}
        {/* FORGOT PASSWORD FORM */}
        {/* ================================================= */}
        {authMode === 'forgot' && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-slate-800 tracking-tight">Forgot Password</h3>
              <p className="text-sm text-slate-500 mt-1">Input your account email to request a reset link.</p>
            </div>

            <form onSubmit={handleForgotSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="john.doe@gmail.com"
                    value={loginEmail}
                    onChange={e => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                Request Reset Link
              </button>
            </form>

            <div className="text-center border-t border-slate-100 pt-4 text-xs">
              <button
                onClick={() => setAuthMode('login')}
                className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
              >
                ← Back to Login
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
