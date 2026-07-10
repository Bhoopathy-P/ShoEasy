export interface Category {
  id: number;
  name: string;
  description: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  discount: number; // percentage, e.g. 10 for 10%
  rating: number;
  stock: number;
  description: string;
  categoryId: number;
  brand: string;
  sku: string;
  image: string;
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password?: string; // hashed or plain text for testing
  gender: string;
  dob: string;
  role: 'user' | 'admin';
  addressId?: number;
}

export interface Address {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  type: 'shipping' | 'billing';
}

export interface CartItem {
  id: number;
  userId: number;
  productId: number;
  quantity: number;
}

export interface WishlistItem {
  id: number;
  userId: number;
  productId: number;
}

export interface Order {
  id: number;
  userId: number;
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  total: number;
  subtotal: number;
  discount: number;
  shipping: number;
  paymentMethod: 'Cash on Delivery' | 'Credit Card' | 'UPI' | 'Net Banking';
  addressId: number;
  createdAt: string;
  items: OrderItem[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  price: number;
}

export interface Payment {
  id: number;
  orderId: number;
  method: string;
  transactionId: string;
  status: string;
  amount: number;
  createdAt: string;
}

// QA Types
export interface Bug {
  id: number;
  code: string;
  title: string;
  description: string;
  module: string;
  stepsToReproduce: string;
  expectedBehavior: string;
  isEnabled: boolean;
}

export interface TestCase {
  id: string; // TC-001, etc.
  module: string;
  title: string;
  description: string;
  preconditions: string;
  steps: string[];
  expectedResult: string;
  status: 'Passed' | 'Failed' | 'Unexecuted';
  notes?: string;
}

export interface BugReport {
  id: string; // BUG-001
  title: string;
  description: string;
  stepsToReproduce: string;
  expectedResult: string;
  actualResult: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  module: string;
  status: 'Open' | 'Resolved' | 'Closed';
  createdAt: string;
}
