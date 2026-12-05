"use client";

import React, { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Edit3,
  Power,
  X,
  Package,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  VALID_HARDWARE_CATEGORIES,
  VALID_HARDWARE_IMAGE_ICONS,
  slugifyProductName,
  type AdminHardwareProduct,
  type HardwareCategory,
  type HardwareImageIcon,
} from "@/lib/products";

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  category: HardwareCategory;
  price: string;
  originalPrice: string;
  stockQuantity: string;
  specs: string;
  warranty: string;
  imageUrl: string;
  imageIcon: HardwareImageIcon;
  isActive: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  slug: "",
  category: "laptops",
  price: "",
  originalPrice: "",
  stockQuantity: "0",
  specs: "",
  warranty: "",
  imageUrl: "",
  imageIcon: "laptop",
  isActive: true,
};

export function AdminProductsPanel() {
  const [products, setProducts] = useState<AdminHardwareProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        search: search.trim(),
        category: categoryFilter,
        status: statusFilter,
      });
      const res = await fetch(`/api/admin/products?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load products.");
      }
      setProducts(data.products ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: AdminHardwareProduct) => {
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      price: String(product.price),
      originalPrice:
        product.originalPrice !== null ? String(product.originalPrice) : "",
      stockQuantity: String(product.stockQuantity),
      specs: product.specs,
      warranty: product.warranty,
      imageUrl: product.imageUrl ?? "",
      imageIcon: product.imageIcon,
      isActive: product.isActive,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const isEdit = Boolean(form.id);
      const payload = {
        ...(isEdit ? { id: form.id } : {}),
        name: form.name.trim(),
        slug: form.slug.trim() || slugifyProductName(form.name),
        category: form.category,
        price: Number(form.price),
        originalPrice: form.originalPrice.trim()
          ? Number(form.originalPrice)
          : null,
        stockQuantity: Number(form.stockQuantity),
        specs: form.specs.trim(),
        warranty: form.warranty.trim(),
        imageUrl: form.imageUrl.trim() || null,
        imageIcon: form.imageIcon,
        isActive: form.isActive,
      };

      const res = await fetch("/api/admin/products", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || "Failed to save product.");
      }

      setModalOpen(false);
      setNotice(
        isEdit ? "Product updated successfully." : "Product created successfully.",
      );
      await loadProducts();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save product.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (product: AdminHardwareProduct) => {
    if (togglingId) return;
    setTogglingId(product.id);
    setNotice(null);
    setError(null);

    try {
      const res = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: product.id,
          isActive: !product.isActive,
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || "Failed to update product status.");
      }
      setNotice(
        `Product "${product.name}" ${!product.isActive ? "activated" : "deactivated"}.`,
      );
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update product status.",
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="glass-panel p-4 rounded-2xl border border-sky-500/20 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full glass-input pl-9 pr-3 py-1.5 rounded-xl text-xs text-white placeholder-slate-400"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="glass-input px-3 py-1.5 rounded-xl text-xs text-white bg-faajji-950"
          >
            <option value="all">All Categories</option>
            {VALID_HARDWARE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="glass-input px-3 py-1.5 rounded-xl text-xs text-white bg-faajji-950"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="btn-metallic px-4 py-2 rounded-xl text-xs uppercase font-extrabold flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="glass-panel rounded-2xl border border-sky-500/20 p-10 text-center">
          <RefreshCw className="w-6 h-6 text-sky-400 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-300">Loading products...</p>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl border border-sky-500/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 border-b border-white/10 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price (ETB)</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-white/5 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white block">
                        {product.name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {product.slug}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-sky-300 capitalize">
                      {product.category}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-white">
                      {product.price.toLocaleString()} ETB
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 font-mono">
                      {product.stockQuantity}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          product.isActive
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                            : "bg-slate-500/20 text-slate-300 border-slate-500/30"
                        }`}
                      >
                        {product.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-sky-300 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={togglingId === product.id}
                          onClick={() => void handleToggleActive(product)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Power className="w-3 h-3" />
                          <span>
                            {product.isActive ? "Deactivate" : "Activate"}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {products.length === 0 && (
            <div className="p-10 text-center text-slate-400 text-sm">
              <Package className="w-8 h-8 mx-auto mb-2 text-slate-500" />
              No products found.
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-lg rounded-3xl border border-sky-400/30 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <h3 className="text-lg font-bold text-white">
                {form.id ? "Edit Product" : "Add New Product"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-red-500/15 border border-red-400/30 text-xs text-red-200"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={200}
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: prev.id ? prev.slug : slugifyProductName(nextName),
                    }));
                  }}
                  className="w-full glass-input px-3 py-2 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Slug
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) =>
                      setForm({ ...form, slug: e.target.value.toLowerCase() })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        category: e.target.value as HardwareCategory,
                      })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white bg-faajji-950"
                  >
                    {VALID_HARDWARE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Price (ETB)
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Original Price
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Optional"
                    value={form.originalPrice}
                    onChange={(e) =>
                      setForm({ ...form, originalPrice: e.target.value })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={form.stockQuantity}
                    onChange={(e) =>
                      setForm({ ...form, stockQuantity: e.target.value })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Specifications
                </label>
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={form.specs}
                  onChange={(e) => setForm({ ...form, specs: e.target.value })}
                  className="w-full glass-input px-3 py-2 rounded-xl text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Warranty
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={form.warranty}
                    onChange={(e) =>
                      setForm({ ...form, warranty: e.target.value })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">
                    Fallback Icon
                  </label>
                  <select
                    value={form.imageIcon}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        imageIcon: e.target.value as HardwareImageIcon,
                      })
                    }
                    className="w-full glass-input px-3 py-2 rounded-xl text-white bg-faajji-950"
                  >
                    {VALID_HARDWARE_IMAGE_ICONS.map((icon) => (
                      <option key={icon} value={icon}>
                        {icon}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  Image URL (Optional)
                </label>
                <input
                  type="text"
                  placeholder="https://... or /images/..."
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value })
                  }
                  className="w-full glass-input px-3 py-2 rounded-xl text-white"
                />
              </div>

              <label className="flex items-center gap-2 pt-1 text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="rounded border-white/20"
                />
                <span>Active (visible and purchasable in Hardware Store)</span>
              </label>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-metallic px-5 py-2 rounded-xl font-extrabold uppercase disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
