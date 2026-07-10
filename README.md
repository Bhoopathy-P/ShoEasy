# ShopEasy™: E-Commerce Manual Testing Practice Lab

Welcome to **ShopEasy**, a comprehensive, beginner-friendly B2C E-Commerce web application custom-designed to serve as an interactive playground for Manual Software QA Testing practice. 

ShopEasy looks and behaves like a highly polished, real-world retail platform. However, beneath its elegant interface lie **30 intentional, cross-layered functional bugs** and **200 pre-loaded test cases** mapped directly to the system requirements. This combination makes it the ultimate workspace for students and QA enthusiasts to learn test case writing, boundary values verification, defect tracking, and dynamic bug analysis.

---

## 🚀 Key Features

### 🛒 Elegant Storefront Client
A responsive, high-fidelity retail experience representing **20 standard e-commerce submodules**:
*   **Splash Loader & Welcome Screens** (FR-01)
*   **Auth Gates** (Login, Password pre-fills, Complete account registration forms) (FR-02)
*   **Catalog Search & Advanced Filters** (Filter by category, rating, brand; sort by pricing or name) (FR-03)
*   **Shopping Cart & Wishlist Engines** (With real-time subtotal, coupon processing, and shipping fees) (FR-04)
*   **Checkout & Payment Gateways** (Simulated Cash-on-Delivery, Net Banking, Credit Card CVV, and UPI QR code scanners) (FR-05)
*   **Interactive Admin Console** (Sales charts, product inventory manager, user account deleter, and status managers) (FR-06)

### 🔬 QA Testing & Practice Companion Panel
A professional split-pane layout containing QA assets directly in the browser:
1.  **Software Requirement Specification (SRS):** Full specifications, business rules (BVA constraints), and test plan outlines.
2.  **200 Interactive Test Cases:** Fully structured test scripts. Execute them inside the app, mark them **Passed** or **Failed**, add run notes, and track real-time pass metrics.
3.  **30 Intentional Bugs Controller:** Individual toggle switches let you turn each of the 30 bugs **ON** or **OFF** dynamically. This lets students prove that their test cases fail when a bug is active, and pass when it is fixed!
4.  **Active Defect Logger:** Report bugs, write steps to reproduce, select severities, and **export complete Markdown Bug Reports** with a single click to paste into Jira, GitHub, or Excel.

---

## 🛠️ Technology Stack

*   **Frontend:** React 19, TypeScript, Tailwind CSS, motion (animations), Lucide Icons
*   **Backend:** Node.js, Express, tsx (dev loader)
*   **Bundler:** Vite 6, esbuild (bundles server to self-contained ESM/CJS)
*   **Database:** High-speed, in-memory relational database state pre-seeded with 50 products, 5 categories, 20 users, and 20 historic customer orders.

---

## 🔑 Pre-Seeded Testing Accounts

Use these credentials to log in and conduct test scripts:

### 🚨 Administrative Account
*   **Email:** `admin@shopeasy.com`
*   **Password:** `adminPassword123!`

### 👤 Standard Customer Account
*   **Email:** `john.doe@gmail.com`
*   **Password:** `Password123!`

---

## 📂 Project Structure

```
/
├── server.ts                 # Express Full-Stack Server & Bug Injection APIs
├── package.json              # Scripts and Dependencies
├── vite.config.ts            # Vite bundler options
├── src/
│   ├── main.tsx              # React client entry point
│   ├── App.tsx               # Main application layout, routers & states
│   ├── types.ts              # Global type interfaces (TestCase, Bug, Product, etc.)
│   ├── data/
│   │   └── sampleData.ts     # Master seeds: 50 Products, 30 Bugs, 200 Test Cases
│   └── components/
│       ├── QAWorkspace.tsx   # Manual testing panel (SRS, Run cases, Bug Switches, Defect Logger)
│       ├── AdminPanel.tsx    # Admin metrics, CRUD product forms, order managers
│       ├── LoginModal.tsx    # Complete auth modal (Login, Register, Forgot Forms)
│       ├── ProductCard.tsx   # Catalog item card with rating & stock glitch states
│       ├── HomeDashboard.tsx # Storefront dashboard, categories scroll, filters
│       ├── CartPage.tsx      # Shopping Cart with discount calculations
│       ├── WishlistPage.tsx  # Bookmark listings with index splice desync bug
│       ├── CheckoutPage.tsx  # Address validation and payment simulation gates
│       └── ProfilePage.tsx   # Customer profile details and past order history
```

---

## 🏃 Run Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Run in Development Mode
Starts the Express server on port `3000` with hot-reloading for both front-end and back-end:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

### 3. Build & Run in Production
Compiles the React frontend static files and bundles the Express server using esbuild:
```bash
npm run build
npm start
```

---

## 🐛 The 30 Intentional Bugs Reference

| Bug Code | Module | Bug Title / Description |
| :--- | :--- | :--- |
| **BUG-SPL-001** | Splash Screen | Splash screen loads indefinitely instead of transitioning after 2s. |
| **BUG-SPL-002** | Splash Screen | Skip button is missing or unclickable. |
| **BUG-LGN-001** | Login | SQL injection vulnerability allows any login using `' OR '1'='1`. |
| **BUG-LGN-002** | Login | "Remember Me" checkbox is unclickable due to a layout overlap glitch. |
| **BUG-LGN-003** | Login | Empty fields don't show specific error highlights. |
| **BUG-LGN-004** | Logout | Session stays partially active on logout, prefilling coordinates. |
| **BUG-REG-001** | Registration | Date of Birth calendar allows choosing future dates. |
| **BUG-REG-002** | Registration | Valid 6-digit pin codes are rejected as invalid. |
| **BUG-REG-003** | Registration | Exactly 10-digit phone numbers are rejected as invalid. |
| **BUG-HOME-001**| Home Dashboard | Trending products loop is off-by-one, showing 3 items instead of 4. |
| **BUG-HOME-002**| Home Dashboard | Horizontal category selection fails on the "Furniture" category. |
| **BUG-HOME-003**| Home Dashboard | Search queries are strictly case-sensitive, violating search standards. |
| **BUG-FILT-001**| Filters | Selecting "4 Stars & Up" rating filter includes 3-star products. |
| **BUG-FILT-002**| Filters | Sorting by "Price: High to Low" actually sorts low to high. |
| **BUG-DET-001** | Product Details | Stock level of exactly 5 units displays as "Out of Stock". |
| **BUG-DET-002** | Product Details | Product image is broken for SKU: `ELEC-LPT-002`. |
| **BUG-DET-003** | Product Details | Star ratings display 5 stars for all products regardless of actual score. |
| **BUG-WISH-001**| Wishlist | Deleting the first item in the wishlist removes the second item instead. |
| **BUG-WISH-002**| Wishlist | Badges in the header fail to refresh count when items are removed. |
| **BUG-CART-001**| Shopping Cart | Shipping charge of $10 is added twice to the final total sub- $100. |
| **BUG-CART-002**| Shopping Cart | Cart quantity allows typing negative integers, subtracting from total price. |
| **BUG-CART-003**| Shopping Cart | Cart quantity can exceed warehouse stock levels, bypassing stock rules. |
| **BUG-CART-004**| Shopping Cart | Coupon "WELCOME10" compounds infinitely on clicking apply multiple times. |
| **BUG-CHK-001** | Checkout | Street address validation rejects special characters like `#`, `/`, `-`. |
| **BUG-CHK-002** | Checkout | Checkout form allows submitting with empty contact fields. |
| **BUG-PAY-001** | Payment | Credit card rejects standard 3-digit CVV codes, demanding 4 digits. |
| **BUG-PAY-002** | Payment | Net banking dropdown throws a console exception on Bank of America selection. |
| **BUG-ADM-001** | Admin Metrics | Sales Revenue calculations use original price instead of discounted sale price. |
| **BUG-ADM-002** | Admin CRUD | Adding a new product without an image CDN crash saves empty image slots. |
| **BUG-ADM-003** | Admin CRUD | Deleting a user with items in their cart crashes the server (Dangling Cart). |

---

## 🎓 Practice Ideas for Students

1.  **Requirement Traceability:** Map any of the **200 Test Cases** to the **Software Specification (SRS)** to verify that all functional requirements have full testing coverage.
2.  **Boundary Value Analysis:** Test the Shopping Cart with quantities of `-1`, `0`, `1`, `99`, and `100` to find out how calculations break under bounds.
3.  **Bug Reporting:** Act as a real QA Engineer. Enable a set of bugs from the panel, find them on the storefront, log a bug report, and **Export the Defect Markdown report** to submit as a homework task.
