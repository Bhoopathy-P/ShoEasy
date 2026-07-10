import React from 'react';
import { Star, Heart, ShoppingCart } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  key?: any;
  product: Product;
  onViewDetails: (p: Product) => void;
  onToggleWishlist: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  isWishlisted: boolean;
  isRatingGlitchActive: boolean; // BUG-DET-003
  isStockGlitchActive: boolean; // BUG-DET-001
  isImageGlitchActive: boolean; // BUG-DET-002
}

export default function ProductCard({
  product,
  onViewDetails,
  onToggleWishlist,
  onAddToCart,
  isWishlisted,
  isRatingGlitchActive,
  isStockGlitchActive,
  isImageGlitchActive
}: ProductCardProps) {
  const originalPrice = product.price;
  const discountAmount = originalPrice * (product.discount / 100);
  const salePrice = originalPrice - discountAmount;

  // Bug 9: stock === 5 shows "Out of Stock"
  const isOutOfStock = product.stock === 0 || (isStockGlitchActive && product.stock === 5);

  // Bug 10: Broken product image for SKU ELEC-LPT-002
  const isImageBroken = isImageGlitchActive && product.sku === 'ELEC-LPT-002';
  const imageUrl = isImageBroken 
    ? 'https://images.unsplash.com/photo-error-broken-404-notfound-path' 
    : product.image;

  // Render stars: Bug 11 always shows 5 filled stars
  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFilled = isRatingGlitchActive ? true : i <= Math.round(product.rating);
      stars.push(
        <Star
          key={i}
          className={`h-3 w-3 ${isFilled ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`}
        />
      );
    }
    return stars;
  };

  return (
    <div 
      className="bg-white rounded-xl shadow-xs border border-slate-200/80 overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:shadow-md hover:border-slate-300"
      id={`product_card_${product.id}`}
    >
      <div className="relative bg-slate-50 overflow-hidden aspect-square flex items-center justify-center">
        {/* Heart Wishlist Overlay */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product);
          }}
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-full shadow-xs border transition-all z-10 cursor-pointer ${
            isWishlisted 
              ? 'bg-rose-50 text-rose-500 border-rose-100' 
              : 'bg-white/90 text-slate-400 border-slate-100 hover:text-slate-600 hover:bg-white'
          }`}
          id={`wishlist_btn_${product.id}`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
        </button>

        {/* Product Image */}
        <img
          src={imageUrl}
          alt={product.name}
          referrerPolicy="no-referrer"
          onClick={() => onViewDetails(product)}
          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500 cursor-pointer"
          onError={(e) => {
            // Log broken image error to console for testers to verify
            console.warn(`[ShopEasy QA Alert] Failed to load product image for ${product.name} (SKU: ${product.sku})`);
          }}
        />

        {/* Discount Badge */}
        {product.discount > 0 && (
          <span className="absolute bottom-2.5 left-2.5 bg-rose-500 text-white font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
            {product.discount}% OFF
          </span>
        )}

        {/* Stock Status Badge */}
        {isOutOfStock ? (
          <span className="absolute top-2.5 left-2.5 bg-rose-600 text-white font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
            Out Of Stock
          </span>
        ) : product.stock <= 5 ? (
          <span className="absolute top-2.5 left-2.5 bg-amber-500 text-white font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded shadow-xs">
            Only {product.stock} Left!
          </span>
        ) : null}
      </div>

      {/* Card Content */}
      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="flex justify-between items-center text-[10px] text-slate-400 font-semibold">
            <span>{product.brand}</span>
            <div className="flex items-center space-x-0.5">
              {renderStars()}
              <span className="ml-1 text-slate-500 font-bold">({isRatingGlitchActive ? '5.0' : product.rating})</span>
            </div>
          </div>
          
          <h4 
            onClick={() => onViewDetails(product)}
            className="text-xs font-bold text-slate-800 line-clamp-2 hover:text-slate-900 cursor-pointer hover:underline h-8"
          >
            {product.name}
          </h4>
        </div>

        <div className="flex justify-between items-center mt-3.5 pt-2.5 border-t border-slate-100">
          <div>
            {product.discount > 0 ? (
              <div className="flex items-baseline space-x-1.5">
                <span className="text-sm font-bold text-slate-800">${salePrice.toFixed(2)}</span>
                <span className="text-[10px] text-slate-400 line-through">${originalPrice.toFixed(2)}</span>
              </div>
            ) : (
              <span className="text-sm font-bold text-slate-800">${originalPrice.toFixed(2)}</span>
            )}
            <span className="text-[9px] text-slate-400 font-mono block tracking-tight mt-0.5">SKU: {product.sku}</span>
          </div>

          <button
            onClick={() => onAddToCart(product)}
            disabled={isOutOfStock}
            className={`p-2 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
              isOutOfStock 
                ? 'bg-slate-100 text-slate-300 border border-slate-200/50 cursor-not-allowed' 
                : 'bg-slate-800 hover:bg-slate-700 text-white hover:shadow-xs'
            }`}
            id={`add_to_cart_btn_${product.id}`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
