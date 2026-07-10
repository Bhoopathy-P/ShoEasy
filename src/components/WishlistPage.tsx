import React from 'react';
import { Heart, Trash2, ShoppingCart, HelpCircle } from 'lucide-react';
import { Product } from '../types';

interface WishlistPageProps {
  wishlistProducts: Product[];
  onToggleWishlist: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  onViewProductDetails: (p: Product) => void;
  isFirstItemDeletionGlitchActive: boolean; // BUG-WISH-001
}

export default function WishlistPage({
  wishlistProducts,
  onToggleWishlist,
  onAddToCart,
  onViewProductDetails,
  isFirstItemDeletionGlitchActive
}: WishlistPageProps) {

  const handleRemoveWishlist = (product: Product, index: number) => {
    if (isFirstItemDeletionGlitchActive) {
      // Bug 13: deletion desync
      // If deleting the first item (index 0), it deletes the second item (index 1) in database or fails!
      if (index === 0 && wishlistProducts.length > 1) {
        alert('Validation Bug Trace: First item deletion desync (BUG-WISH-001) triggered! Deleting the first item in the list removes the adjacent item instead.');
        onToggleWishlist(wishlistProducts[1]); // Delete index 1 instead of index 0!
      } else {
        onToggleWishlist(product);
      }
    } else {
      onToggleWishlist(product);
    }
  };

  return (
    <div className="space-y-6" id="wishlist_page_viewport">
      <div className="flex items-center space-x-2">
        <Heart className="h-6 w-6 text-slate-700 fill-rose-500 text-rose-500" />
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">Your Wishlist</h2>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="py-16 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/25">
          <Heart className="h-12 w-12 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-bold text-slate-700">Your wishlist is empty</p>
          <p className="text-xs text-slate-400 mt-1">Bookmark items you like and they will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="wishlist_items_grid">
            {wishlistProducts.map((p, idx) => {
              const originalPrice = p.price;
              const salePrice = originalPrice * (1 - p.discount / 100);

              return (
                <div 
                  key={p.id}
                  className="p-4 bg-white border border-slate-200 rounded-xl flex items-center space-x-4 hover:shadow-xs transition-shadow text-xs"
                  id={`wishlist_row_${p.id}`}
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    className="w-16 h-16 object-cover rounded-lg border bg-slate-50 cursor-pointer shrink-0"
                    onClick={() => onViewProductDetails(p)}
                    referrerPolicy="no-referrer"
                  />
                  
                  <div className="flex-1 min-w-0">
                    <span className="text-[10px] text-slate-400 font-semibold">{p.brand}</span>
                    <h4 
                      onClick={() => onViewProductDetails(p)}
                      className="font-bold text-slate-800 leading-snug line-clamp-1 hover:underline cursor-pointer"
                    >
                      {p.name}
                    </h4>
                    <div className="flex items-baseline space-x-1.5 mt-1">
                      <span className="font-bold text-slate-800">${salePrice.toFixed(2)}</span>
                      {p.discount > 0 && (
                        <span className="text-[10px] text-slate-400 line-through">${originalPrice.toFixed(2)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end space-y-2 shrink-0">
                    <button
                      onClick={() => onAddToCart(p)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg text-[10px] flex items-center gap-1 cursor-pointer"
                      id={`wishlist_add_to_cart_${p.id}`}
                    >
                      <ShoppingCart className="h-3 w-3" />
                      Add to Cart
                    </button>
                    
                    <button
                      onClick={() => handleRemoveWishlist(p, idx)}
                      className="text-slate-400 hover:text-rose-500 p-1 rounded flex items-center gap-1 cursor-pointer"
                      title="Remove Bookmark"
                      id={`wishlist_delete_btn_${p.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="text-[10px]">Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {isFirstItemDeletionGlitchActive && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-500 text-[10px] flex items-start gap-1.5">
              <HelpCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                <strong>* Bug active (BUG-WISH-001):</strong> First wishlist deletion desync is enabled. If you click "Remove" on the FIRST row above, the SECOND row item will be removed instead. Renders a major discrepancy for manual testing scripts.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
