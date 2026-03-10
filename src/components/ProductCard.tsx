import React from "react";
import { Package, Edit2, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { Product } from "../services/productService";
import { auth } from "../firebase";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart, onEdit, onDelete }) => {
  const isOwner = auth.currentUser?.uid === product.authorUid;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl overflow-hidden shadow-sm border border-zinc-100 hover:shadow-md transition-shadow group"
    >
      <div className="aspect-[4/3] overflow-hidden bg-zinc-100 relative">
        <img 
          src={product.image_url} 
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          referrerPolicy="no-referrer"
        />
        {product.quantity <= 0 && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center">
            <span className="bg-zinc-900 text-white px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wider">
              Out of Stock
            </span>
          </div>
        )}
      </div>
      <div className="p-6">
        <div className="flex justify-between items-start mb-2">
          <h3 className="text-lg font-semibold leading-tight">{product.name}</h3>
          <div className="flex flex-col items-end">
            <span className="text-lg font-light text-zinc-500">UGx {product.price.toLocaleString()}</span>
            {isOwner && (
              <div className="flex gap-2 mt-2">
                <button 
                  onClick={() => onEdit(product)}
                  className="p-1.5 hover:bg-zinc-100 rounded-lg text-zinc-400 hover:text-zinc-900 transition-colors"
                  title="Edit Product"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => {
                    if (window.confirm("Are you sure you want to delete this product?")) {
                      onDelete(product.id);
                    }
                  }}
                  className="p-1.5 hover:bg-red-50 rounded-lg text-zinc-400 hover:text-red-600 transition-colors"
                  title="Delete Product"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
        <p className="text-zinc-500 text-sm mb-6 line-clamp-2 leading-relaxed">
          {product.description}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
            <Package className="w-3.5 h-3.5" />
            <span>{product.quantity} available</span>
          </div>
          <button 
            onClick={() => onAddToCart(product)}
            disabled={product.quantity <= 0}
            className="bg-zinc-900 text-white px-5 py-2.5 rounded-2xl text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
          >
            Add to Cart
          </button>
        </div>
      </div>
    </motion.div>
  );
};
