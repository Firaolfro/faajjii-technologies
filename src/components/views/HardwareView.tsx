
"use client";

import React, { useEffect, useState } from "react";
import {
  Laptop,
  Printer,
  Wifi,
  Headphones,
  Package,
  ShoppingCart,
  Search,
  CheckCircle,
  Truck,
  ShieldCheck,
  CreditCard,
  ArrowRight,
  Plus,
  Minus,
  X,
  AlertCircle,
} from "lucide-react";

import type { HardwareProduct } from "@/lib/products";
export type { HardwareProduct } from "@/lib/products";

export interface CartItem {
  product: HardwareProduct;
  quantity: number;
}

interface HardwareViewProps {
  onAddToCart: (product: HardwareProduct) => void;
  cart: CartItem[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onClearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CATEGORIES = [
  { id: "all", label: "All Hardware" },
  { id: "laptops", label: "Laptops & PCs" },
  { id: "networking", label: "Networking" },
  { id: "printers", label: "Printers & Office" },
  { id: "peripherals", label: "Peripherals" },
];

const DELIVERY_SUBCITIES = [
  { value: "Bole, Addis Ababa", label: "Bole Sub-City, Addis Ababa" },
  { value: "Kirkos, Addis Ababa", label: "Kirkos Sub-City, Addis Ababa" },
  { value: "Yeka, Addis Ababa", label: "Yeka Sub-City, Addis Ababa" },
  {
    value: "Nifas Silk-Lafto, Addis Ababa",
    label: "Nifas Silk-Lafto, Addis Ababa",
  },
  { value: "Arada, Addis Ababa", label: "Arada Sub-City, Addis Ababa" },
  { value: "Gullele, Addis Ababa", label: "Gullele Sub-City, Addis Ababa" },
  {
    value: "Outside Addis Ababa",
    label: "Outside Addis Ababa (Regional Delivery)",
  },
];

interface ProductsResponse {
  success: boolean;
  products: HardwareProduct[];
  error?: string;
}

export function HardwareView({
  onAddToCart,
  cart,
  onUpdateQuantity,
  onClearCart,
  isCartOpen,
  setIsCartOpen,
}: HardwareViewProps) {
  const [products, setProducts] = useState<HardwareProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [checkoutStep, setCheckoutStep] = useState<
    "cart" | "address" | "success"
  >("cart");

  const [deliverySubcity, setDeliverySubcity] = useState(
    "Bole, Addis Ababa",
  );
  const [phoneNumber, setPhoneNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [lastOrderRef, setLastOrderRef] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Load the real active product catalog from the server.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setIsLoadingProducts(true);
      setProductsError("");

      try {
        const response = await fetch("/api/products", {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        const result = (await response.json()) as ProductsResponse;

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Unable to load products. Please try again.",
          );
        }

        if (!Array.isArray(result.products)) {
          throw new Error("The product catalog response is invalid.");
        }

        setProducts(result.products);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setProductsError(
          error instanceof Error
            ? error.message
            : "Unable to load products. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingProducts(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      selectedCategory === "all" ||
      product.category === selectedCategory;

    const normalizedSearch = searchQuery.trim().toLowerCase();

    const matchesSearch =
      !normalizedSearch ||
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.specs.toLowerCase().includes(normalizedSearch) ||
      product.category.toLowerCase().includes(normalizedSearch);

    return matchesCategory && matchesSearch;
  });

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  const renderIcon = (type: string) => {
    switch (type) {
      case "printer":
        return <Printer className="w-8 h-8 text-sky-400" />;
      case "wifi":
        return <Wifi className="w-8 h-8 text-cyan-400" />;
      case "headphones":
        return <Headphones className="w-8 h-8 text-blue-400" />;
      case "package":
        return <Package className="w-8 h-8 text-sky-400" />;
      default:
        return <Laptop className="w-8 h-8 text-sky-400" />;
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting || cart.length === 0) return;

    setIsSubmitting(true);
    setCheckoutError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: phoneNumber.trim(),
          deliverySubcity,
          paymentMethod: "Cash on Delivery",
          items: cart.map((item) => ({
            id: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error ||
            "Unable to place your order. Please try again.",
        );
      }

      const orderNumber = result.order?.order_number;

      if (typeof orderNumber !== "string" || !orderNumber) {
        throw new Error(
          "The order was submitted, but its reference could not be retrieved. Please contact support before retrying.",
        );
      }

      setLastOrderRef(orderNumber);
      setCheckoutStep("success");
      onClearCart();
    } catch (error) {
      setCheckoutError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-28 md:pb-16">
      {/* Division Header */}
      <div className="text-center max-w-3xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-3">
          Division 02 &bull; Hardware Online Sales &amp; Delivery
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Authentic IT Hardware &amp; Fast Delivery
        </h1>

        <p className="mt-3 text-base text-slate-300">
          Laptops, networking gear, office printers, and peripherals
          sourced from authorized distributors with local Ethiopian
          warranty.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-slate-300">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10">
            <Truck className="w-4 h-4 text-sky-400" />
            <span>Doorstep Addis Ababa Delivery</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Warranty Information</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10">
            <CreditCard className="w-4 h-4 text-cyan-400" />
            <span>Cash on Delivery</span>
          </div>
        </div>
      </div>

      {/* Search and Category Filters */}
      <div className="glass-panel p-4 rounded-2xl border border-sky-500/20 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 scrollbar-none">
          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === category.id
                  ? "bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(56,189,248,0.4)]"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search laptops, switches, printers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full glass-input pl-10 pr-4 py-2 rounded-xl text-xs text-white placeholder-slate-400"
          />
        </div>
      </div>

      {/* Product Catalog */}
      {isLoadingProducts ? (
        <div
          className="glass-panel rounded-2xl p-12 text-center border border-white/10"
          role="status"
        >
          <div className="w-8 h-8 border-2 border-sky-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-300">
            Loading hardware products...
          </p>
        </div>
      ) : productsError ? (
        <div
          className="glass-panel rounded-2xl p-8 text-center border border-red-500/30"
          role="alert"
        >
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-sm text-red-300">{productsError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 btn-metallic px-5 py-2 rounded-xl text-xs font-bold"
          >
            Reload Page
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border border-white/10">
          <Package className="w-10 h-10 text-slate-500 mx-auto mb-3" />
          <p className="text-sm text-slate-300">
            {products.length === 0
              ? "No hardware products are currently available."
              : "No products match your search."}
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="mt-3 text-xs text-sky-400 hover:text-sky-300"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="glass-panel rounded-3xl p-5 border border-white/10 hover:border-sky-400/40 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="w-full h-36 rounded-2xl bg-gradient-to-br from-faajji-900 to-faajji-950 border border-white/5 flex items-center justify-center relative overflow-hidden group-hover:scale-[1.02] transition-transform">
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-wider ${
                        product.inStock
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                          : "bg-red-500/20 text-red-300 border-red-500/30"
                      }`}
                    >
                      {product.inStock ? "In Stock" : "Out of Stock"}
                    </span>
                  </div>

                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading="lazy"
                      className="w-full h-full object-contain p-3"
                    />
                  ) : (
                    renderIcon(product.imageIcon)
                  )}
                </div>

                <div className="mt-4">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400">
                    {product.category}
                  </span>

                  <h3 className="text-sm font-bold text-white mt-1 line-clamp-2 leading-snug">
                    {product.name}
                  </h3>

                  <p className="text-xs text-slate-400 mt-1.5 line-clamp-2">
                    {product.specs}
                  </p>

                  <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-2">
                    <ShieldCheck className="w-3 h-3 text-sky-400" />
                    <span>{product.warranty}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block -mb-0.5">
                    Price
                  </span>

                  <span className="text-base font-extrabold text-white">
                    {product.price.toLocaleString()}{" "}
                    <span className="text-xs font-semibold text-sky-400">
                      ETB
                    </span>
                  </span>

                  {product.originalPrice !== null &&
                    product.originalPrice > product.price && (
                      <span className="block text-[10px] text-slate-500 line-through">
                        {product.originalPrice.toLocaleString()} ETB
                      </span>
                    )}
                </div>

                <button
                  onClick={() => onAddToCart(product)}
                  disabled={!product.inStock}
                  className="btn-metallic p-2.5 rounded-xl hover:scale-105 transition-transform flex items-center justify-center text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Add to Cart"
                  aria-label={`Add ${product.name} to cart`}
                >
                  <ShoppingCart className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Cart Drawer and Checkout */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-faajji-950 border-l border-sky-500/20 h-full p-6 flex flex-col justify-between overflow-y-auto shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-sky-400" />
                  <h3 className="text-lg font-bold text-white">
                    Your Shopping Cart
                  </h3>
                </div>

                <button
                  onClick={() => setIsCartOpen(false)}
                  className="text-slate-400 hover:text-white p-1"
                  aria-label="Close shopping cart"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {checkoutStep === "cart" && (
                <div className="mt-5 space-y-4">
                  {cart.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 text-sm">
                      Your cart is currently empty.
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item.product.id}
                        className="glass-panel p-3.5 rounded-2xl flex items-center justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">
                            {item.product.name}
                          </h4>

                          <span className="text-xs font-semibold text-sky-400">
                            {(
                              item.product.price * item.quantity
                            ).toLocaleString()}{" "}
                            ETB
                          </span>
                        </div>

                        <div className="flex items-center gap-2 bg-faajji-900 rounded-lg p-1 border border-white/10">
                          <button
                            onClick={() =>
                              onUpdateQuantity(item.product.id, -1)
                            }
                            className="p-1 hover:text-sky-300 text-slate-300"
                            aria-label={`Decrease ${item.product.name} quantity`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          <span className="text-xs font-bold text-white px-1">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              onUpdateQuantity(item.product.id, 1)
                            }
                            disabled={item.quantity >= 100}
                            className="p-1 hover:text-sky-300 text-slate-300 disabled:opacity-40"
                            aria-label={`Increase ${item.product.name} quantity`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {checkoutStep === "address" && (
                <form
                  id="checkout-form"
                  onSubmit={handleCheckoutSubmit}
                  className="mt-5 space-y-4"
                >
                  <h4 className="text-sm font-bold text-white">
                    Delivery &amp; Payment Information
                  </h4>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Full Name
                    </label>

                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Your Name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Phone Number (For Delivery Confirmation)
                    </label>

                    <input
                      type="tel"
                      required
                      minLength={7}
                      maxLength={20}
                      placeholder="+251 911 000000"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Delivery Sub-City
                    </label>

                    <select
                      value={deliverySubcity}
                      onChange={(e) => setDeliverySubcity(e.target.value)}
                      className="w-full glass-input px-3.5 py-2.5 rounded-xl text-xs text-white bg-faajji-900"
                    >
                      {DELIVERY_SUBCITIES.map((subcity) => (
                        <option
                          key={subcity.value}
                          value={subcity.value}
                        >
                          {subcity.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Payment Method
                    </label>

                    <div className="p-3 rounded-xl border bg-sky-500/20 border-sky-400 text-sky-300">
                      <span className="block text-xs font-bold">
                        Cash on Delivery
                      </span>
                      <span className="text-[10px] text-slate-300">
                        Pay when your order arrives.
                      </span>
                    </div>
                  </div>

                  {checkoutError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{checkoutError}</span>
                    </div>
                  )}
                </form>
              )}

              {checkoutStep === "success" && (
                <div className="py-10 text-center flex flex-col items-center">
                  <CheckCircle className="w-16 h-16 text-emerald-400 mb-3 animate-bounce" />

                  <h4 className="text-lg font-bold text-white">
                    Order Request Received!
                  </h4>

                  <p className="text-xs text-slate-300 mt-2 max-w-xs">
                    Your hardware order request has been saved. Our team
                    will contact you to confirm delivery and payment.
                  </p>

                  <div className="mt-5 p-3 rounded-xl bg-white/5 border border-white/10 text-xs text-sky-300 font-mono">
                    Order Ref: {lastOrderRef}
                  </div>
                </div>
              )}
            </div>

            {/* Cart and Checkout Actions */}
            <div className="pt-4 border-t border-white/10">
              {checkoutStep === "cart" && cart.length > 0 && (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-semibold text-slate-300">
                      Total:
                    </span>

                    <span className="text-xl font-extrabold text-white">
                      {cartTotal.toLocaleString()}{" "}
                      <span className="text-xs text-sky-400">ETB</span>
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      setCheckoutError("");
                      setCheckoutStep("address");
                    }}
                    className="w-full btn-metallic py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold flex items-center justify-center gap-2"
                  >
                    <span>Proceed To Delivery</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {checkoutStep === "address" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setCheckoutError("");
                      setCheckoutStep("cart");
                    }}
                    className="w-1/3 py-3 rounded-xl text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 disabled:opacity-50"
                  >
                    Back
                  </button>

                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={isSubmitting || cart.length === 0}
                    className="w-2/3 btn-metallic py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? "Submitting..." : "Complete Order"}
                  </button>
                </div>
              )}

              {checkoutStep === "success" && (
                <button
                  onClick={() => {
                    setCheckoutStep("cart");
                    setIsCartOpen(false);
                    setCustomerName("");
                    setPhoneNumber("");
                    setCheckoutError("");
                    setLastOrderRef("");
                  }}
                  className="w-full btn-metallic py-3 rounded-xl text-xs uppercase tracking-wider font-extrabold"
                >
                  Continue Shopping
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
