import React, { useState, useEffect } from "react";
import { ShoppingCart, CreditCard, CheckCircle, X, ShoppingBag, AlertCircle, LogIn, LogOut, Plus } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ProductGrid } from "./components/ProductGrid";
import { ProductForm } from "./components/ProductForm";
import { productService, Product } from "./services/productService";
import { auth, signInWithGoogle, logout } from "./firebase";
import { onAuthStateChanged, User } from "firebase/auth";

interface CartItem extends Product {
  cartQuantity: number;
}

const PaxLogo = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="25" fill="currentColor"/>
    <path d="M30 30 L70 30 L70 45 L50 45 L50 55 L70 55 L70 70 L30 70 Z" fill="white"/>
    <circle cx="75" cy="25" r="8" fill="#10b981"/>
  </svg>
);

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const data = await productService.getProducts();
      setProducts(data);
    } catch (err) {
      setError("Could not load products. Please try again later.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setProductToEdit(product);
    setIsFormOpen(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await productService.deleteProduct(productId);
      fetchProducts();
    } catch (err) {
      alert("Failed to delete product.");
      console.error(err);
    }
  };

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.cartQuantity >= product.quantity) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, cartQuantity: item.cartQuantity + 1 } : item
        );
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === productId) {
          const newQty = Math.max(1, Math.min(item.quantity, item.cartQuantity + delta));
          return { ...item, cartQuantity: newQty };
        }
        return item;
      })
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.cartQuantity, 0);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCheckingOut(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerInfo.name,
          customerEmail: customerInfo.email,
          items: cart.map(item => ({ id: item.id, quantity: item.cartQuantity, price: item.price })),
          totalPrice: cartTotal,
        }),
      });

      if (!response.ok) throw new Error("Checkout failed");
      
      const data = await response.json();
      setOrderSuccess(data.orderId);
      setCart([]);
      setCustomerInfo({ name: "", email: "" });
      fetchProducts(); // Refresh inventory
    } catch (err) {
      alert("Something went wrong during checkout. Please try again.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f5f5] flex items-center justify-center font-sans">
        <div className="animate-pulse flex flex-col items-center">
          <ShoppingBag className="w-12 h-12 text-zinc-400 mb-4" />
          <p className="text-zinc-500 font-medium">Loading catalog...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-zinc-900 font-sans selection:bg-zinc-200">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PaxLogo className="w-10 h-10 text-zinc-900" />
            <h1 className="text-xl font-semibold tracking-tight">Pax Ents App</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 transition-all"
                >
                  <Plus className="w-4 h-4" />
                  Post Product
                </button>
                <div className="flex items-center gap-3 pl-4 border-l border-zinc-200">
                  <img src={user.photoURL || ""} alt={user.displayName || ""} className="w-8 h-8 rounded-full border border-zinc-200" />
                  <button onClick={logout} className="p-2 hover:bg-zinc-100 rounded-lg transition-colors text-zinc-500">
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={signInWithGoogle}
                className="flex items-center gap-2 px-4 py-2 border border-zinc-200 rounded-xl text-sm font-medium hover:bg-zinc-50 transition-all"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            )}
            
            <button 
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 hover:bg-zinc-100 rounded-full transition-colors"
            >
              <ShoppingCart className="w-6 h-6" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-zinc-900 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white">
                  {cart.reduce((sum, item) => sum + item.cartQuantity, 0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
            <AlertCircle className="w-5 h-5" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        <ProductGrid 
          products={products} 
          onAddToCart={addToCart} 
          onEdit={handleEditProduct}
          onDelete={handleDeleteProduct}
        />

        <ProductForm 
          isOpen={isFormOpen} 
          onClose={() => {
            setIsFormOpen(false);
            setProductToEdit(null);
          }} 
          onSuccess={fetchProducts} 
          productToEdit={productToEdit}
        />
      </main>

      {/* Cart Sidebar */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-zinc-900/40 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <h2 className="text-xl font-semibold">Your Cart</h2>
                <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-400">
                    <ShoppingBag className="w-16 h-16 mb-4 opacity-20" />
                    <p className="text-lg">Your cart is empty</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex gap-4">
                      <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-100 flex-shrink-0">
                        <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between mb-1">
                          <h4 className="font-medium text-sm">{item.name}</h4>
                          <button onClick={() => removeFromCart(item.id)} className="text-zinc-400 hover:text-red-500">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-zinc-500 text-sm mb-3">${item.price.toFixed(2)}</p>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center border border-zinc-200 rounded-xl overflow-hidden">
                            <button 
                              onClick={() => updateCartQuantity(item.id, -1)}
                              className="px-3 py-1 hover:bg-zinc-50 border-r border-zinc-200"
                            >
                              -
                            </button>
                            <span className="px-4 py-1 text-sm font-medium">{item.cartQuantity}</span>
                            <button 
                              onClick={() => updateCartQuantity(item.id, 1)}
                              className="px-3 py-1 hover:bg-zinc-50 border-l border-zinc-200"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="p-6 border-t border-zinc-100 bg-zinc-50/50">
                  <div className="flex justify-between mb-6">
                    <span className="text-zinc-500">Subtotal</span>
                    <span className="text-xl font-semibold">${cartTotal.toFixed(2)}</span>
                  </div>
                  
                  <form onSubmit={handleCheckout} className="space-y-4">
                    <div className="space-y-3">
                      <input 
                        type="text" 
                        placeholder="Full Name" 
                        required
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-4 py-3 rounded-2xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                      />
                      <input 
                        type="email" 
                        placeholder="Email Address" 
                        required
                        value={customerInfo.email}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-4 py-3 rounded-2xl border border-zinc-200 focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all"
                      />
                    </div>
                    <button 
                      type="submit"
                      disabled={isCheckingOut}
                      className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all disabled:opacity-50"
                    >
                      {isCheckingOut ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <CreditCard className="w-5 h-5" />
                          Complete Order
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Success Modal */}
      <AnimatePresence>
        {orderSuccess && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOrderSuccess(null)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-white rounded-[40px] p-12 max-w-lg w-full text-center shadow-2xl"
            >
              <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-8">
                <CheckCircle className="w-12 h-12 text-emerald-600" />
              </div>
              <h2 className="text-3xl font-bold mb-4 tracking-tight">Order Confirmed!</h2>
              <p className="text-zinc-500 mb-8 leading-relaxed">
                Thank you for your purchase. Your order <span className="font-mono font-bold text-zinc-900">#{orderSuccess}</span> has been received and is being processed.
              </p>
              <button 
                onClick={() => setOrderSuccess(null)}
                className="w-full bg-zinc-900 text-white py-4 rounded-2xl font-semibold hover:bg-zinc-800 transition-all"
              >
                Back to Store
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-zinc-200 mt-20">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-6">
              <PaxLogo className="w-8 h-8 text-zinc-900" />
              <span className="font-bold tracking-tight">Pax Ents App</span>
            </div>
            <p className="text-zinc-500 max-w-sm leading-relaxed">
              Premium quality products delivered to your doorstep. We focus on design, utility, and customer satisfaction.
            </p>
          </div>
          <div>
            <h4 className="font-bold mb-6 text-sm uppercase tracking-widest">Support</h4>
            <ul className="space-y-4 text-zinc-500 text-sm">
              <li><a href="#" className="hover:text-zinc-900 transition-colors">Shipping Policy</a></li>
              <li><a href="#" className="hover:text-zinc-900 transition-colors">Return Center</a></li>
              <li><a href="#" className="hover:text-zinc-900 transition-colors">Contact Us</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-6 text-sm uppercase tracking-widest">Company</h4>
            <ul className="space-y-4 text-zinc-500 text-sm">
              <li><a href="#" className="hover:text-zinc-900 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-zinc-900 transition-colors">Sustainability</a></li>
              <li><a href="#" className="hover:text-zinc-900 transition-colors">Careers</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-20 pt-8 border-t border-zinc-100 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-zinc-400 font-medium uppercase tracking-widest">
          <p>© 2026 Pax Ents App Inc. All rights reserved.</p>
          <div className="flex gap-8">
            <a href="#" className="hover:text-zinc-900 transition-colors">Privacy</a>
            <a href="#" className="hover:text-zinc-900 transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
