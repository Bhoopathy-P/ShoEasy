import React, { useState } from 'react';
import { Search, SlidersHorizontal, ArrowUpDown, ChevronRight, BookOpen, Laptop, Shirt, Sofa, Heart, Grid, AlertCircle, ShoppingBag } from 'lucide-react';
import { Product, Category } from '../types';
import ProductCard from './ProductCard';

interface HomeDashboardProps {
  products: Product[];
  categories: Category[];
  wishlistProductIds: number[];
  onViewProductDetails: (p: Product) => void;
  onToggleWishlist: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  onCategorySelect: (id: number | null) => void;
  selectedCategoryId: number | null;
  // Bug States
  isTrendingMissingItem: boolean; // BUG-HOME-001
  isRatingGlitchActive: boolean; // BUG-DET-003
  isStockGlitchActive: boolean; // BUG-DET-001
  isImageGlitchActive: boolean; // BUG-DET-002
}

export default function HomeDashboard({
  products,
  categories,
  wishlistProductIds,
  onViewProductDetails,
  onToggleWishlist,
  onAddToCart,
  onCategorySelect,
  selectedCategoryId,
  isTrendingMissingItem,
  isRatingGlitchActive,
  isStockGlitchActive,
  isImageGlitchActive
}: HomeDashboardProps) {
  // Local state for search & filtering inside dashboard
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [selectedSort, setSelectedSort] = useState('name_a_z');
  const [selectedRatingFilter, setSelectedRatingFilter] = useState<number | null>(null);
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  // Extract all unique brands from products list
  const uniqueBrands = Array.from(new Set(products.map(p => p.brand)));

  // Category Icon helper
  const getCategoryIcon = (id: number) => {
    switch(id) {
      case 1: return <Laptop className="h-5 w-5" />;
      case 2: return <Shirt className="h-5 w-5" />;
      case 3: return <Sofa className="h-5 w-5" />;
      case 4: return <Heart className="h-5 w-5" />;
      case 5: return <BookOpen className="h-5 w-5" />;
      default: return <Grid className="h-5 w-5" />;
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput);
  };

  // Trending Section Products:
  // Usually, we show indices 0 to 3 (4 items).
  // If Bug #6 (isTrendingMissingItem) is true, we only show indices 0 to 2 (3 items) due to loop off-by-one!
  const trendingCount = isTrendingMissingItem ? 3 : 4;
  const trendingProducts = products
    .filter(p => p.rating >= 4.6 && p.discount > 0)
    .slice(0, trendingCount);

  return (
    <div className="space-y-8" id="home_dashboard_viewport">
      {/* 1. Hero Promo Banner */}
      <div 
        className="relative rounded-2xl overflow-hidden bg-slate-900 text-white min-h-[220px] flex items-center p-6 md:p-10 shadow-xs"
        id="hero_promotion_banner"
      >
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&q=80')] bg-cover bg-center mix-blend-overlay opacity-30" />
        <div className="relative max-w-lg space-y-3 z-10">
          <span className="bg-rose-500 text-white text-[10px] uppercase font-extrabold tracking-widest px-2.5 py-1 rounded">
            Big Summer Sale
          </span>
          <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Up to 50% Off Top Brands
          </h1>
          <p className="text-xs md:text-sm text-slate-200 font-medium">
            Discover unmatched deals on phones, laptop workstations, premium clothing, home organizers, and best-selling books.
          </p>
          <div className="pt-2.5 flex items-center gap-4 text-xs font-bold">
            <span className="text-emerald-400">Coupon WELCOME10 for 10% off</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-200">Free shipping over $100</span>
          </div>
        </div>
      </div>

      {/* 2. Horizontal Categories Horizontal Scrollbar */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Browse Product Categories</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" id="categories_grid_list">
          <button
            onClick={() => onCategorySelect(null)}
            className={`p-3.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-2 cursor-pointer ${
              selectedCategoryId === null 
                ? 'bg-slate-800 text-white border-slate-800 shadow-sm' 
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
            id="category_button_all"
          >
            <Grid className="h-5 w-5" />
            <span className="text-xs font-bold">All Catalog</span>
          </button>
          
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => onCategorySelect(cat.id)}
              className={`p-3.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center space-y-2 cursor-pointer ${
                selectedCategoryId === cat.id 
                  ? 'bg-slate-800 text-white border-slate-800 shadow-sm' 
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
              id={`category_button_${cat.id}`}
            >
              {getCategoryIcon(cat.id)}
              <span className="text-xs font-bold">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. Trending Products Slider */}
      {selectedCategoryId === null && !activeSearch && (
        <div className="space-y-3">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Trending Deals of the Week
            </h3>
            <span className="text-xs text-rose-500 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-100">Hot Sales</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="trending_products_section">
            {trendingProducts.map(p => (
              <ProductCard
                key={p.id}
                product={p}
                onViewDetails={onViewProductDetails}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                isWishlisted={wishlistProductIds.includes(p.id)}
                isRatingGlitchActive={isRatingGlitchActive}
                isStockGlitchActive={isStockGlitchActive}
                isImageGlitchActive={isImageGlitchActive}
              />
            ))}
          </div>
          {isTrendingMissingItem && (
            <span className="text-[10px] text-amber-500 font-bold block bg-amber-500/10 border border-amber-500/20 rounded p-2 mt-1">
              * Bug Trace: BUG-HOME-001 (Trending Products section) is active. Product list loop displays only 3 cards instead of 4, leaving a broken 4-grid column gap on high screens.
            </span>
          )}
        </div>
      )}

      {/* 4. Filter, Sort, and Catalog Search */}
      <div className="border border-slate-200 rounded-xl bg-slate-50/50 p-4 space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-stretch gap-3">
          {/* Search Bar Form */}
          <form onSubmit={handleSearchSubmit} className="flex-1">
            <div className="relative">
              <input
                type="text"
                placeholder="Search products by brand or name (e.g., iPhone, Sony, Nike...)"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-slate-500"
                id="catalog_search_input"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>
          </form>

          {/* Buttons for Filtering & Sorting */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1 text-xs font-semibold px-3 py-2 border rounded-lg transition-colors cursor-pointer ${
                showFilters ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              id="toggle_filters_btn"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
            </button>

            <div className="flex items-center space-x-1.5 text-xs">
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={selectedSort}
                onChange={e => setSelectedSort(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg p-2 font-semibold focus:outline-none cursor-pointer"
                id="catalog_sort_selector"
              >
                <option value="name_a_z">Name: A to Z</option>
                <option value="price_low_high">Price: Low to High</option>
                <option value="price_high_low">Price: High to Low</option>
                <option value="rating_high_low">Rating: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter Drawer Body */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 border-t border-slate-200 pt-4 text-xs">
            {/* Rating Filter */}
            <div>
              <span className="font-bold text-slate-700 block mb-1.5 uppercase tracking-wide text-[10px]">Filter Rating</span>
              <div className="space-y-1">
                {[5, 4, 3].map(ratingValue => (
                  <button
                    key={ratingValue}
                    onClick={() => setSelectedRatingFilter(selectedRatingFilter === ratingValue ? null : ratingValue)}
                    className={`w-full text-left px-2.5 py-1.5 rounded transition-colors flex justify-between items-center cursor-pointer ${
                      selectedRatingFilter === ratingValue ? 'bg-slate-200 text-slate-800 font-bold' : 'hover:bg-slate-100 text-slate-600'
                    }`}
                  >
                    <span>{ratingValue} Stars & Up</span>
                    <span className="text-[10px] text-slate-400">{ratingValue === 4 ? '(subject to BUG-FILT-001)' : ''}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Brand Filter */}
            <div>
              <span className="font-bold text-slate-700 block mb-1.5 uppercase tracking-wide text-[10px]">Filter Brand</span>
              <select
                value={selectedBrandFilter}
                onChange={e => setSelectedBrandFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg p-2 w-full font-semibold focus:outline-none cursor-pointer"
              >
                <option value="">All Brands</option>
                {uniqueBrands.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Clear Filters */}
            <div className="flex items-end">
              <button
                onClick={() => {
                  setSelectedRatingFilter(null);
                  setSelectedBrandFilter('');
                  setSearchInput('');
                  setActiveSearch('');
                }}
                className="w-full py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg text-center cursor-pointer transition-colors"
                id="clear_filters_btn"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Main Catalog Products List Grid */}
      <CatalogFetcherGrid
        selectedCategoryId={selectedCategoryId}
        activeSearch={activeSearch}
        selectedSort={selectedSort}
        selectedRating={selectedRatingFilter}
        selectedBrand={selectedBrandFilter}
        wishlistProductIds={wishlistProductIds}
        onViewProductDetails={onViewProductDetails}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={onAddToCart}
        isRatingGlitchActive={isRatingGlitchActive}
        isStockGlitchActive={isStockGlitchActive}
        isImageGlitchActive={isImageGlitchActive}
      />
    </div>
  );
}

// Inner Component to retrieve and display catalog elements with infinite scrolling or standard pagination
interface CatalogFetcherGridProps {
  selectedCategoryId: number | null;
  activeSearch: string;
  selectedSort: string;
  selectedRating: number | null;
  selectedBrand: string;
  wishlistProductIds: number[];
  onViewProductDetails: (p: Product) => void;
  onToggleWishlist: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  isRatingGlitchActive: boolean;
  isStockGlitchActive: boolean;
  isImageGlitchActive: boolean;
}

function CatalogFetcherGrid({
  selectedCategoryId,
  activeSearch,
  selectedSort,
  selectedRating,
  selectedBrand,
  wishlistProductIds,
  onViewProductDetails,
  onToggleWishlist,
  onAddToCart,
  isRatingGlitchActive,
  isStockGlitchActive,
  isImageGlitchActive
}: CatalogFetcherGridProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchCatalog = async () => {
    setLoading(true);
    let url = `/api/products?page=${page}&limit=12&sort=${selectedSort}`;
    if (selectedCategoryId !== null) url += `&category=${selectedCategoryId}`;
    if (activeSearch) url += `&search=${encodeURIComponent(activeSearch)}`;
    if (selectedRating !== null) url += `&rating=${selectedRating}`;
    if (selectedBrand) url += `&brand=${encodeURIComponent(selectedBrand)}`;

    try {
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products);
        setTotalCount(data.totalCount);
        setTotalPages(data.totalPages);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchCatalog();
  }, [selectedCategoryId, activeSearch, selectedSort, selectedRating, selectedBrand, page]);

  React.useEffect(() => {
    setPage(1); // Reset page on filter shift
  }, [selectedCategoryId, activeSearch, selectedSort, selectedRating, selectedBrand]);

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-400 font-medium flex flex-col items-center justify-center space-y-2">
        <ShoppingBag className="h-10 w-10 text-slate-300 animate-bounce" />
        <span className="text-xs">Fetching catalog inventories...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {products.length === 0 ? (
        <div className="py-16 text-center text-slate-500 border border-dashed border-slate-200 rounded-2xl bg-slate-50/20">
          <AlertCircle className="h-10 w-10 mx-auto text-slate-400 mb-2 animate-pulse" />
          <p className="text-sm font-bold text-slate-700">No products found</p>
          <p className="text-xs text-slate-400 mt-1">Try resetting search strings or removing filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="main_products_grid">
          {products.map(p => (
            <ProductCard
              key={p.id}
              product={p}
              onViewDetails={onViewProductDetails}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              isWishlisted={wishlistProductIds.includes(p.id)}
              isRatingGlitchActive={isRatingGlitchActive}
              isStockGlitchActive={isStockGlitchActive}
              isImageGlitchActive={isImageGlitchActive}
            />
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2 border-t border-slate-150 pt-6">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="px-3.5 py-1.5 rounded-lg border text-xs font-semibold text-slate-600 bg-white border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            id="prev_page_btn"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500 font-semibold">Page {page} of {totalPages}</span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="px-3.5 py-1.5 rounded-lg border text-xs font-semibold text-slate-600 bg-white border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            id="next_page_btn"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
