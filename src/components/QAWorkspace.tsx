import React, { useState, useEffect } from 'react';
import { Play, Bug as BugIcon, CheckCircle2, XCircle, AlertTriangle, FileText, Settings, Download, Trash2, RotateCcw, Copy, ExternalLink, HelpCircle } from 'lucide-react';
import { Bug, TestCase, BugReport } from '../types';

interface QAWorkspaceProps {
  bugs: Bug[];
  onToggleBug: (code: string, isEnabled: boolean) => void;
  onResetBugs: () => void;
  testCases: TestCase[];
  onUpdateTestCase: (id: string, status: 'Passed' | 'Failed' | 'Unexecuted', notes: string) => void;
  onResetTestCases: () => void;
  onResetAllData: () => void;
}

export default function QAWorkspace({
  bugs,
  onToggleBug,
  onResetBugs,
  testCases,
  onUpdateTestCase,
  onResetTestCases,
  onResetAllData
}: QAWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<'docs' | 'cases' | 'bugs' | 'defect-log'>('docs');
  const [docSubTab, setDocSubTab] = useState<'srs' | 'plan' | 'rtm' | 'data'>('srs');
  
  // Test case search / filter states
  const [tcSearch, setTcSearch] = useState('');
  const [tcModuleFilter, setTcModuleFilter] = useState('All');
  const [tcStatusFilter, setTcStatusFilter] = useState('All');
  const [selectedTestCase, setSelectedTestCase] = useState<TestCase | null>(null);
  const [tcNotesInput, setTcNotesInput] = useState('');

  // Bug reporting states
  const [bugReports, setBugReports] = useState<BugReport[]>([]);
  const [newBugReport, setNewBugReport] = useState({
    title: '',
    description: '',
    stepsToReproduce: '',
    expectedResult: '',
    actualResult: '',
    severity: 'Medium' as 'Critical' | 'High' | 'Medium' | 'Low',
    module: 'Login'
  });
  const [copySuccess, setCopySuccess] = useState<string | null>(null);

  // Fetch registered bug reports from server on mount
  const fetchBugReports = async () => {
    try {
      const res = await fetch('/api/bugreports');
      if (res.ok) {
        const data = await res.json();
        setBugReports(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBugReports();
  }, [activeTab]);

  const handleToggleBugLocal = (code: string, currentVal: boolean) => {
    onToggleBug(code, !currentVal);
  };

  const handleUpdateTCLocal = (status: 'Passed' | 'Failed' | 'Unexecuted') => {
    if (!selectedTestCase) return;
    onUpdateTestCase(selectedTestCase.id, status, tcNotesInput);
    setSelectedTestCase(prev => prev ? { ...prev, status, notes: tcNotesInput } : null);
    setTcNotesInput('');
  };

  const handleCreateBugReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/bugreports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBugReport)
      });
      if (res.ok) {
        fetchBugReports();
        setNewBugReport({
          title: '',
          description: '',
          stepsToReproduce: '',
          expectedResult: '',
          actualResult: '',
          severity: 'Medium',
          module: 'Login'
        });
        alert('Bug Report logged successfully into Defect Log!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBugReport = async (id: string) => {
    // Delete local only or simulate status change to Closed
    try {
      const res = await fetch('/api/bugreports/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: 'Closed' })
      });
      if (res.ok) {
        fetchBugReports();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(id);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  // Stats calculations
  const totalTCs = testCases.length;
  const executedTCs = testCases.filter(t => t.status !== 'Unexecuted').length;
  const passedTCs = testCases.filter(t => t.status === 'Passed').length;
  const failedTCs = testCases.filter(t => t.status === 'Failed').length;
  const passRate = executedTCs > 0 ? Math.round((passedTCs / executedTCs) * 100) : 0;
  const executionRate = Math.round((executedTCs / totalTCs) * 100);

  const modulesList = [
    'All', 'Splash Screen', 'Login', 'Registration', 'Home Dashboard', 'Product Categories',
    'Product Search', 'Filter & Sorting', 'Product Details', 'Wishlist', 'Shopping Cart', 'Checkout',
    'Payment', 'Order Confirmation', 'Order History', 'User Profile', 'Change Password',
    'Logout', 'Admin Dashboard', 'Product Management', 'User Management', 'Order Management'
  ];

  // Filter test cases
  const filteredTestCases = testCases.filter(tc => {
    const matchesSearch = tc.title.toLowerCase().includes(tcSearch.toLowerCase()) || 
                          tc.id.toLowerCase().includes(tcSearch.toLowerCase()) ||
                          tc.description.toLowerCase().includes(tcSearch.toLowerCase());
    const matchesModule = tcModuleFilter === 'All' || tc.module === tcModuleFilter;
    const matchesStatus = tcStatusFilter === 'All' || tc.status === tcStatusFilter;
    return matchesSearch && matchesModule && matchesStatus;
  });

  return (
    <div className="flex flex-col h-full bg-slate-900 border-l border-slate-800 text-slate-100 font-sans" id="qa_workspace_panel">
      {/* QA Header */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center flex-wrap gap-2">
        <div className="flex items-center space-x-2">
          <BugIcon className="h-6 w-6 text-emerald-400" />
          <h2 className="text-xl font-bold tracking-tight text-white">QA Testing & Practice Hub</h2>
        </div>
        <div className="flex space-x-2">
          <button 
            onClick={onResetAllData}
            title="Reset all database seed records and test cases"
            className="px-2.5 py-1.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-semibold flex items-center gap-1 border border-amber-500/20 transition-all cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset State
          </button>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-4 bg-slate-950/60 border-b border-slate-800 p-3 text-center text-xs divide-x divide-slate-800">
        <div>
          <span className="text-slate-400 block mb-0.5">Execution Progress</span>
          <span className="text-base font-bold text-white">{executedTCs} / {totalTCs} <span className="text-slate-500 text-xs">({executionRate}%)</span></span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Passed TCs</span>
          <span className="text-base font-bold text-emerald-400">{passedTCs}</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Failed TCs</span>
          <span className="text-base font-bold text-rose-500">{failedTCs}</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Pass Rate (Exec)</span>
          <span className="text-base font-bold text-sky-400">{passRate}%</span>
        </div>
      </div>

      {/* Main Tab Links */}
      <div className="flex border-b border-slate-800 bg-slate-950/20 text-sm">
        <button
          onClick={() => setActiveTab('docs')}
          className={`flex-1 py-3 px-2 text-center border-b-2 font-medium transition-all ${
            activeTab === 'docs' ? 'border-emerald-500 text-emerald-400 bg-slate-950/40' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          1. SRS & Specs
        </button>
        <button
          onClick={() => setActiveTab('cases')}
          className={`flex-1 py-3 px-2 text-center border-b-2 font-medium transition-all ${
            activeTab === 'cases' ? 'border-emerald-500 text-emerald-400 bg-slate-950/40' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          2. Test Cases (200)
        </button>
        <button
          onClick={() => setActiveTab('bugs')}
          className={`flex-1 py-3 px-2 text-center border-b-2 font-medium transition-all ${
            activeTab === 'bugs' ? 'border-emerald-500 text-emerald-400 bg-slate-950/40' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          3. Bug Controller
        </button>
        <button
          onClick={() => setActiveTab('defect-log')}
          className={`flex-1 py-3 px-2 text-center border-b-2 font-medium transition-all ${
            activeTab === 'defect-log' ? 'border-emerald-500 text-emerald-400 bg-slate-950/40' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          4. Defect Logger
        </button>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* TAB 1: DOCUMENTATION */}
        {activeTab === 'docs' && (
          <div className="space-y-4">
            <div className="flex space-x-1 border-b border-slate-800 pb-2">
              {(['srs', 'plan', 'rtm', 'data'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setDocSubTab(tab)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    docSubTab === tab ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-transparent text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {tab === 'srs' && 'Software Spec (SRS)'}
                  {tab === 'plan' && 'Test Plan'}
                  {tab === 'rtm' && 'Traceability (RTM)'}
                  {tab === 'data' && 'Seeded Test Data'}
                </button>
              ))}
            </div>

            {/* Sub-tab Content */}
            <div className="text-slate-300 text-sm leading-relaxed prose prose-invert max-w-none space-y-4">
              {docSubTab === 'srs' && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-1.5">
                      <FileText className="h-5 w-5 text-emerald-400" />
                      1. Project Overview & Scope
                    </h3>
                    <p className="text-slate-300 text-xs">
                      <strong>ShopEasy</strong> is a full-featured B2C e-commerce system built specifically to act as a professional Manual Software Testing playground. It simulates high-fidelity shopping modules, and contains exactly 30 realistic, cross-layered functional bugs, allowing students to learn test writing, edge-case validation, defect logging, and dynamic bug analysis.
                    </p>
                  </div>

                  <div className="border-t border-slate-800 pt-4">
                    <h4 className="font-bold text-white text-sm mb-2 uppercase tracking-wide">Functional Requirements (FR)</h4>
                    <div className="space-y-3 text-xs">
                      <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                        <span className="text-emerald-400 font-bold block">FR-01: Splash Screen Loading</span>
                        Initial loading interface that displays branding, logo, and triggers automated routing sequence to Home Dashboard in 2.0s.
                      </div>
                      <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                        <span className="text-emerald-400 font-bold block">FR-02: Authentication Engine</span>
                        Allows login for existing credentials. Incorporates email structure integrity, password limits (&gt;=8 chars), "Remember Me" credential pre-fill, and error validation alerts. Registration form requires first name, last name, email, phone, password, confirm password, gender, DOB, address line, city, state, and pincode.
                      </div>
                      <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                        <span className="text-emerald-400 font-bold block">FR-03: Catalog Search, Filters, & Sorting</span>
                        Dynamic product search matches queries against names/brands. Filter system isolates products by category selection, brand, minimum rating, and availability. Sorting arranges products by price, rating, and name.
                      </div>
                      <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                        <span className="text-emerald-400 font-bold block">FR-04: Shopping Cart & Wishlist Engines</span>
                        Adds items from cards or details. Wishlist toggles retention and updates header badges. Shopping cart updates unit price * quantity, manages increment/decrement limits based on warehouse stocks, applies coupon codes, and adds standard shipping.
                      </div>
                      <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                        <span className="text-emerald-400 font-bold block">FR-05: Checkout & Dummy Payment Gateways</span>
                        Checkout forms validate shipping coordinates. Simulates CoD, Net Banking (Bank listings), UPI (Mock QR code), and Credit Card options (CVV length integrity, number validations). Upon payment receipt, decrements stocks and generates orders.
                      </div>
                      <div className="bg-slate-950/40 p-2.5 rounded border border-slate-800/60">
                        <span className="text-emerald-400 font-bold block">FR-06: Interactive Admin Panel Dashboards</span>
                        Provides summary cards (Sales revenue, user volume, product count, stock alarms) and sales trend charts. Contains CRUD forms for Product administration, user management, and order status updates.
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-4">
                    <h4 className="font-bold text-white text-sm mb-2 uppercase tracking-wide">Business Rules & Logic (BR)</h4>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-start gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0"></div>
                        <span><strong>BR-01 (Shipping charges):</strong> Orders with cart subtotal strictly under $100.00 incur a flat $10.00 shipping fee. Orders equal to or above $100.00 receive free shipping ($0.00).</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0"></div>
                        <span><strong>BR-02 (Coupon rules):</strong> Coupon code <strong>"WELCOME10"</strong> applies a flat 10% discount to the cart subtotal. Only one coupon can be applied per order (non-compounding).</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 mt-1.5 flex-shrink-0"></div>
                        <span><strong>BR-03 (Stock enforcement):</strong> Users cannot buy more of an item than the warehouse stock. If stock drops to 0, catalog displays "Out of Stock" and disables the buy action.</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {docSubTab === 'plan' && (
                <div className="space-y-4 text-xs">
                  <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
                    <FileText className="h-5 w-5 text-emerald-400" />
                    Software Test Plan (STP)
                  </h3>
                  <div className="bg-slate-950/40 p-3 rounded border border-slate-800 space-y-3">
                    <p><strong>1. Scope:</strong> Master functional validation, boundary values, error alerts, administrative operations, and user profiles of ShopEasy.</p>
                    <p><strong>2. Test Strategy:</strong> Black-box manual testing. Focuses on:
                      <ul className="list-disc pl-5 mt-1 space-y-1">
                        <li><strong>Functional Testing:</strong> Form bounds, buttons, checkouts, database writes.</li>
                        <li><strong>Boundary Value Analysis (BVA):</strong> Negative numbers in cart, stock peaks, empty addresses, 5 vs 6 digits pin codes.</li>
                        <li><strong>Security Testing:</strong> Logout back-button session expiration, SQL Inject checks, CVV verification, password rules.</li>
                        <li><strong>Performance Testing:</strong> Artificial loading latencies inside category retrievals.</li>
                      </ul>
                    </p>
                    <p><strong>3. Entrance Criteria:</strong> Application is active on localhost/Cloud Run port 3000, seeded with 50 products, 5 categories, 20 users, and 20 past orders.</p>
                    <p><strong>4. Exit Criteria:</strong> Verification of exactly 200 functional test cases and logging/debugging of the 30 intentional bugs.</p>
                  </div>
                </div>
              )}

              {docSubTab === 'rtm' && (
                <div className="space-y-4 text-xs">
                  <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
                    <FileText className="h-5 w-5 text-emerald-400" />
                    Requirement Traceability Matrix (RTM)
                  </h3>
                  <p className="text-slate-400">Standard mapping grid correlating System Requirements to Test Case IDs:</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-slate-300 border-collapse border border-slate-800">
                      <thead>
                        <tr className="bg-slate-950 text-white border-b border-slate-800">
                          <th className="p-2 border-r border-slate-800 font-bold">Requirement ID</th>
                          <th className="p-2 border-r border-slate-800 font-bold">Requirement Name</th>
                          <th className="p-2 font-bold">Test Case Range Mapping</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-01</td>
                          <td className="p-2 border-r border-slate-800">Splash Screen</td>
                          <td className="p-2 font-mono">TC-001 to TC-008, TC-SPL-01, TC-SPL-02</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-02</td>
                          <td className="p-2 border-r border-slate-800">Login Authentication</td>
                          <td className="p-2 font-mono">TC-009 to TC-025, TC-LGN-01 to TC-LGN-05</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-03</td>
                          <td className="p-2 border-r border-slate-800">Registration Fields & Validations</td>
                          <td className="p-2 font-mono">TC-026 to TC-045, TC-REG-01 to TC-REG-03</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-04</td>
                          <td className="p-2 border-r border-slate-800">Home Dashboard Carousel & Banners</td>
                          <td className="p-2 font-mono">TC-046 to TC-060, TC-HOM-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-05</td>
                          <td className="p-2 border-r border-slate-800">Category Catalog Navigation</td>
                          <td className="p-2 font-mono">TC-061 to TC-075</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-06</td>
                          <td className="p-2 border-r border-slate-800">Product Search Queries</td>
                          <td className="p-2 font-mono">TC-076 to TC-090, TC-SRCH-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-07</td>
                          <td className="p-2 border-r border-slate-800">Filters & Sorting Methods</td>
                          <td className="p-2 font-mono">TC-091 to TC-105, TC-FILT-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-08</td>
                          <td className="p-2 border-r border-slate-800">Product Details Pages</td>
                          <td className="p-2 font-mono">TC-106 to TC-120, TC-DET-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-09</td>
                          <td className="p-2 border-r border-slate-800">Wishlist Operations</td>
                          <td className="p-2 font-mono">TC-121 to TC-130, TC-WISH-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-10</td>
                          <td className="p-2 border-r border-slate-800">Shopping Cart calculations</td>
                          <td className="p-2 font-mono">TC-131 to TC-145, TC-CART-01 to TC-CART-03</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-11</td>
                          <td className="p-2 border-r border-slate-800">Checkout forms validation</td>
                          <td className="p-2 font-mono">TC-146 to TC-155, TC-CHK-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-12</td>
                          <td className="p-2 border-r border-slate-800">Payment Gateway Simulators</td>
                          <td className="p-2 font-mono">TC-156 to TC-165, TC-PAY-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-13</td>
                          <td className="p-2 border-r border-slate-800">Order Confirmation & History</td>
                          <td className="p-2 font-mono">TC-166 to TC-175, TC-HIST-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-14</td>
                          <td className="p-2 border-r border-slate-800">User Profile Management</td>
                          <td className="p-2 font-mono">TC-176 to TC-185, TC-PROF-01</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-slate-800 font-mono text-emerald-400">FR-15</td>
                          <td className="p-2 border-r border-slate-800">Admin Metrics & Sales Reports</td>
                          <td className="p-2 font-mono">TC-186 to TC-200, TC-ADM-01, TC-ADM-02</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {docSubTab === 'data' && (
                <div className="space-y-4 text-xs">
                  <h3 className="text-lg font-bold text-white flex items-center gap-1.5">
                    <FileText className="h-5 w-5 text-emerald-400" />
                    Seeded Testing Accounts
                  </h3>
                  <p className="text-slate-300">Use these pre-loaded accounts to log in and conduct software tests inside the app:</p>
                  
                  <div className="bg-slate-950/40 p-3 rounded border border-slate-800 space-y-3">
                    <div className="border-b border-slate-800 pb-2">
                      <span className="bg-rose-500/10 text-rose-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-rose-500/20">Admin Credentials</span>
                      <div className="grid grid-cols-2 mt-1.5 gap-2">
                        <div><strong>Email:</strong> <code className="text-emerald-400">admin@shopeasy.com</code></div>
                        <div><strong>Password:</strong> <code className="text-emerald-400">adminPassword123!</code></div>
                      </div>
                    </div>
                    <div>
                      <span className="bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border border-blue-500/20">User Credentials (Standard)</span>
                      <div className="grid grid-cols-2 mt-1.5 gap-2">
                        <div><strong>Email:</strong> <code className="text-emerald-400">john.doe@gmail.com</code></div>
                        <div><strong>Password:</strong> <code className="text-emerald-400">Password123!</code></div>
                      </div>
                      <div className="grid grid-cols-2 mt-1.5 gap-2 text-[11px] text-slate-400">
                        <div>* Also pre-seeded: <code>jane.smith@yahoo.com</code>, <code>sarah.w@gmail.com</code> with password <code>Password123!</code></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: INTERACTIVE TEST RUNNER */}
        {activeTab === 'cases' && (
          <div className="flex flex-col h-full space-y-3">
            {/* Filter Toolbar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Search Cases</label>
                <input
                  type="text"
                  placeholder="ID, Title, Desc..."
                  value={tcSearch}
                  onChange={e => setTcSearch(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Filter Module</label>
                <select
                  value={tcModuleFilter}
                  onChange={e => setTcModuleFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-emerald-500"
                >
                  {modulesList.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Filter Status</label>
                <select
                  value={tcStatusFilter}
                  onChange={e => setTcStatusFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="All">All Statuses</option>
                  <option value="Passed">Passed</option>
                  <option value="Failed">Failed</option>
                  <option value="Unexecuted">Unexecuted</option>
                </select>
              </div>
            </div>

            {/* Main Section: Master-Detail List */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-3 min-h-[300px]">
              {/* Test Cases List Column (2/5) */}
              <div className="md:col-span-2 border border-slate-800 rounded bg-slate-950/40 overflow-y-auto max-h-[480px]">
                <div className="p-2 border-b border-slate-800 bg-slate-950 text-xs font-bold uppercase tracking-wider text-slate-400 flex justify-between items-center">
                  <span>Test Cases ({filteredTestCases.length})</span>
                  <button 
                    onClick={onResetTestCases}
                    className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    Clear Runs
                  </button>
                </div>
                {filteredTestCases.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">No test cases found matching filters.</div>
                ) : (
                  <div className="divide-y divide-slate-850">
                    {filteredTestCases.map(tc => {
                      let statusBg = 'bg-slate-800 text-slate-400 border-slate-700';
                      if (tc.status === 'Passed') statusBg = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                      if (tc.status === 'Failed') statusBg = 'bg-rose-500/10 text-rose-400 border-rose-500/20';

                      return (
                        <button
                          key={tc.id}
                          onClick={() => {
                            setSelectedTestCase(tc);
                            setTcNotesInput(tc.notes || '');
                          }}
                          className={`w-full text-left p-2.5 text-xs transition-all flex items-start space-x-2 border-l-2 hover:bg-slate-900 cursor-pointer ${
                            selectedTestCase?.id === tc.id ? 'bg-slate-800/80 border-l-emerald-500' : 'border-l-transparent'
                          }`}
                        >
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${statusBg}`}>
                            {tc.id}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-slate-200 truncate">{tc.title}</div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">{tc.module}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Test Case Detail Column (3/5) */}
              <div className="md:col-span-3 border border-slate-800 rounded bg-slate-950/20 p-3.5 flex flex-col justify-between overflow-y-auto max-h-[480px]">
                {selectedTestCase ? (
                  <div className="space-y-3.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex justify-between items-start flex-wrap gap-1 border-b border-slate-800 pb-2">
                        <div>
                          <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/20 font-bold uppercase tracking-wide">
                            {selectedTestCase.id}
                          </span>
                          <span className="ml-2 text-slate-400 text-xs font-semibold">{selectedTestCase.module}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-xs">
                          <span className="text-slate-400">Current Status:</span>
                          <span className={`font-bold ${
                            selectedTestCase.status === 'Passed' ? 'text-emerald-400' : 
                            selectedTestCase.status === 'Failed' ? 'text-rose-400' : 'text-slate-400'
                          }`}>
                            {selectedTestCase.status}
                          </span>
                        </div>
                      </div>

                      <h4 className="text-base font-bold text-white leading-snug">{selectedTestCase.title}</h4>
                      <p className="text-slate-300 text-xs leading-relaxed">{selectedTestCase.description}</p>

                      <div className="text-xs space-y-2 bg-slate-950/60 p-3 rounded border border-slate-800/60">
                        <div>
                          <strong className="text-slate-400 block mb-0.5">Preconditions:</strong>
                          <span className="text-slate-300 italic">{selectedTestCase.preconditions}</span>
                        </div>
                        <div>
                          <strong className="text-slate-400 block mb-0.5">Test Steps:</strong>
                          <ul className="space-y-1.5 mt-1">
                            {selectedTestCase.steps.map((step, sIdx) => (
                              <li key={sIdx} className="text-slate-300 text-[11px] leading-relaxed pl-1 border-l border-emerald-500/30">
                                {step}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <strong className="text-slate-400 block mb-0.5">Expected Result:</strong>
                          <span className="text-emerald-300 font-medium">{selectedTestCase.expectedResult}</span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-800 pt-3 mt-4 space-y-3">
                      <div>
                        <label className="block text-slate-400 text-xs font-semibold mb-1">Execution Notes (Optional)</label>
                        <textarea
                          placeholder="Log actual behavior, observations, or failed logs..."
                          value={tcNotesInput}
                          onChange={e => setTcNotesInput(e.target.value)}
                          className="w-full h-16 bg-slate-900 border border-slate-700 rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500 resize-none"
                        />
                      </div>
                      
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleUpdateTCLocal('Passed')}
                          className="flex-1 py-2 rounded bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark Pass
                        </button>
                        <button
                          onClick={() => handleUpdateTCLocal('Failed')}
                          className="flex-1 py-2 rounded bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          Mark Fail
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-500">
                    <Play className="h-10 w-10 text-slate-600 mb-2 animate-pulse" />
                    <p className="text-xs">Select a test case from the list on the left to begin execution and record results.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BUG CONTROLLER */}
        {activeTab === 'bugs' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                  <BugIcon className="h-5 w-5 text-emerald-400" />
                  30 Intentional Bugs Controller
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">Toggle bugs on and off in real-time to inspect API behaviors and practice manual testing flows.</p>
              </div>
              <button
                onClick={onResetBugs}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Enable All Bugs
              </button>
            </div>

            {/* Bugs list */}
            <div className="grid grid-cols-1 gap-3 max-h-[520px] overflow-y-auto">
              {bugs.map(bug => (
                <div 
                  key={bug.code}
                  className={`p-3.5 rounded-lg border text-xs transition-all ${
                    bug.isEnabled 
                      ? 'bg-rose-500/5 border-rose-500/20 hover:border-rose-500/35' 
                      : 'bg-slate-950/40 border-slate-800 hover:border-slate-750'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          bug.isEnabled 
                            ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {bug.code}
                        </span>
                        <span className="text-slate-400 text-[10px] font-semibold">{bug.module}</span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-1.5">{bug.title}</h4>
                      <p className="text-slate-300 mt-1 leading-relaxed text-[11px]">{bug.description}</p>
                    </div>

                    {/* Switch Toggle */}
                    <div className="flex items-center space-x-2 ml-4 shrink-0 mt-1">
                      <span className={`text-[10px] font-bold ${bug.isEnabled ? 'text-rose-400' : 'text-slate-500'}`}>
                        {bug.isEnabled ? 'ACTIVE BUG' : 'FIXED'}
                      </span>
                      <button
                        onClick={() => handleToggleBugLocal(bug.code, bug.isEnabled)}
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                          bug.isEnabled ? 'bg-rose-500' : 'bg-slate-800'
                        }`}
                      >
                        <div className={`bg-white w-4 h-4 rounded-full shadow transition-transform ${
                          bug.isEnabled ? 'transform translate-x-4' : ''
                        }`} />
                      </button>
                    </div>
                  </div>

                  {/* Accordion Spoiler for Steps to Reproduce */}
                  <details className="mt-3 border-t border-slate-800 pt-2 text-[11px]">
                    <summary className="text-slate-400 hover:text-slate-300 font-semibold cursor-pointer flex items-center gap-1 select-none">
                      <HelpCircle className="h-3.5 w-3.5 text-slate-500" />
                      View Steps & Expected Behavior
                    </summary>
                    <div className="mt-2 pl-2 border-l border-slate-800 space-y-2 text-slate-300 bg-slate-950/30 p-2 rounded">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">Steps to Reproduce:</span>
                        <p className="whitespace-pre-line mt-0.5">{bug.stepsToReproduce}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold block">Expected Behavior:</span>
                        <p className="mt-0.5 text-emerald-400">{bug.expectedBehavior}</p>
                      </div>
                    </div>
                  </details>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: DEFECT LOGGER */}
        {activeTab === 'defect-log' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            {/* Log form (2/5) */}
            <div className="lg:col-span-2 border border-slate-800 rounded-lg p-3.5 bg-slate-950/40">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <FileText className="h-4.5 w-4.5 text-emerald-400" />
                Report a Defect
              </h3>
              <form onSubmit={handleCreateBugReport} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Bug Title*</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Cart subtotal does not subtract discount"
                    value={newBugReport.title}
                    onChange={e => setNewBugReport(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Module*</label>
                    <select
                      value={newBugReport.module}
                      onChange={e => setNewBugReport(prev => ({ ...prev, module: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500"
                    >
                      {modulesList.filter(m => m !== 'All').map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Severity*</label>
                    <select
                      value={newBugReport.severity}
                      onChange={e => setNewBugReport(prev => ({ ...prev, severity: e.target.value as any }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Description*</label>
                  <textarea
                    required
                    placeholder="Provide a summary of the defect..."
                    value={newBugReport.description}
                    onChange={e => setNewBugReport(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full h-14 bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-semibold mb-1">Steps to Reproduce</label>
                  <textarea
                    placeholder="1. Go to Cart&#10;2. Type coupon WELCOME10&#10;3. Click Apply"
                    value={newBugReport.stepsToReproduce}
                    onChange={e => setNewBugReport(prev => ({ ...prev, stepsToReproduce: e.target.value }))}
                    className="w-full h-14 bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Expected Result</label>
                    <input
                      type="text"
                      placeholder="Coupon applied once"
                      value={newBugReport.expectedResult}
                      onChange={e => setNewBugReport(prev => ({ ...prev, expectedResult: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">Actual Result</label>
                    <input
                      type="text"
                      placeholder="Coupon applied multiple times"
                      value={newBugReport.actualResult}
                      onChange={e => setNewBugReport(prev => ({ ...prev, actualResult: e.target.value }))}
                      className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded cursor-pointer transition-colors mt-1"
                >
                  Log Bug Report
                </button>
              </form>
            </div>

            {/* Logs List (3/5) */}
            <div className="lg:col-span-3 border border-slate-800 rounded-lg p-3.5 bg-slate-950/20 flex flex-col justify-between max-h-[500px]">
              <div className="flex justify-between items-center mb-3 border-b border-slate-800 pb-2 flex-wrap gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <AlertTriangle className="h-4.5 w-4.5 text-rose-400" />
                  Active Defect Log ({bugReports.length})
                </h3>
                {bugReports.length > 0 && (
                  <button
                    onClick={() => {
                      const markdown = bugReports.map(r => `## ${r.id}: ${r.title}\n- **Module:** ${r.module}\n- **Severity:** ${r.severity}\n- **Status:** ${r.status}\n- **Description:** ${r.description}\n- **Steps:**\n${r.stepsToReproduce}\n- **Expected:** ${r.expectedResult}\n- **Actual:** ${r.actualResult}\n`).join('\n---\n\n');
                      copyToClipboard(markdown, 'defect-export');
                    }}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-all"
                  >
                    <Copy className="h-3 w-3" />
                    {copySuccess === 'defect-export' ? 'Copied MD!' : 'Export MD'}
                  </button>
                )}
              </div>

              {bugReports.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center py-10">
                  <AlertTriangle className="h-8 w-8 text-slate-600 mb-2" />
                  <p className="text-xs">Your logged bug reports appear here. Fill the form on the left to add a defect.</p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[400px]">
                  {bugReports.map(report => {
                    let severityColor = 'bg-slate-800 text-slate-300';
                    if (report.severity === 'Critical') severityColor = 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
                    if (report.severity === 'High') severityColor = 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
                    if (report.severity === 'Medium') severityColor = 'bg-blue-500/20 text-blue-400 border border-blue-500/30';

                    return (
                      <div key={report.id} className="p-3 bg-slate-950/60 rounded border border-slate-850 text-[11px] space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-bold text-white text-xs block">{report.id}: {report.title}</span>
                            <span className="text-slate-400 text-[10px] mt-0.5 block">{report.module} • {new Date(report.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="flex space-x-1.5 items-center">
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${severityColor}`}>
                              {report.severity}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                              report.status === 'Open' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}>
                              {report.status}
                            </span>
                            <button
                              onClick={() => handleDeleteBugReport(report.id)}
                              title="Resolve / Close Defect"
                              className="text-slate-500 hover:text-emerald-400 p-0.5 rounded cursor-pointer"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <p className="text-slate-300 leading-relaxed bg-slate-950 p-2 rounded border border-slate-900">{report.description}</p>
                        
                        {report.stepsToReproduce && (
                          <div className="text-[10px] text-slate-400">
                            <strong>Steps:</strong>
                            <p className="text-slate-300 whitespace-pre-line bg-slate-950/40 p-1.5 rounded mt-0.5 font-mono">{report.stepsToReproduce}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div><strong>Expected:</strong> <span className="text-emerald-400">{report.expectedResult || 'N/A'}</span></div>
                          <div><strong>Actual:</strong> <span className="text-rose-400">{report.actualResult || 'N/A'}</span></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
