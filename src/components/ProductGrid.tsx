import React from "react";
import { ProductCard } from "./ProductCard";

import { Product } from "../services/productService";

interface ProductGridProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (productId: string) => void;
}

export const ProductGrid: React.FC<ProductGridProps> = ({ products, onAddToCart, onEdit, onDelete }) => {
  if (products.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-zinc-200">
        <p className="text-zinc-400">No products found in the catalog.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {products.map((product) => (
        <ProductCard 
          key={product.id} 
          product={product} 
          onAddToCart={onAddToCart} 
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};
