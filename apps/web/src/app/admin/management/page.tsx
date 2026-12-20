"use client";

import React, { useEffect, useState, useMemo } from "react";
import { AlertTriangle, Edit2, Layers, Package, Trash2, Upload, Users } from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  Button, Card, CardHeader, checkboxClass, EmptyState, ErrorState, Field, FormCard, IconButton, inputClass,
  LoadingState, PageHeader, SearchInput, Select, StatCard, StockBadge, Table, TableMessage, TBody, Td, Th, THead,
  Thumb, Tr,
} from "@/components/admin/ui";

export default function AdminManagementPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");

  // Selection
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  // Editing state
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    productName: "",
    categoryId: "",
    supplierId: "",
    price: "",
    currentStock: "",
    reorderLevel: "30",
    expiryDate: "",
    imageUrl: "",
    description: "",
  });

  const loadAllData = async () => {
    setLoading(true);
    setError("");
    const failed = (err: any) => {
      setError(err.message);
      return [];
    };
    try {
      const [prods, cats, sups] = await Promise.all([
        fetchApi<any[]>("/api/products/admin").catch(failed),
        fetchApi<any[]>("/api/categories").catch(failed),
        fetchApi<any[]>("/api/suppliers").catch(failed),
      ]);

      setProducts(prods || []);
      setCategories(cats || []);
      setSuppliers(sups || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Compute KPI stats from real DB values
  const totalProductsCount = products.length;
  const lowStockCount = products.filter(
    (p) => Number(p.currentStock ?? 0) <= Number(p.reorderLevel ?? 10)
  ).length;
  const totalInventoryValue = products.reduce((acc, p) => {
    const pr = parseFloat(p.price || "0") || 0;
    const st = Number(p.currentStock ?? 0);
    return acc + pr * st;
  }, 0);
  const totalSuppliersCount = suppliers.length;

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.productName?.toLowerCase().includes(q) ||
          p.categoryName?.toLowerCase().includes(q) ||
          p.supplierName?.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((p) => String(p.categoryId) === String(categoryFilter));
    }

    if (supplierFilter !== "all") {
      result = result.filter((p) => String(p.supplierId) === String(supplierFilter));
    }

    if (statusFilter !== "all") {
      if (statusFilter === "low-stock") {
        result = result.filter((p) => (p.currentStock ?? 0) <= (p.reorderLevel ?? 10));
      } else if (statusFilter === "in-stock") {
        result = result.filter((p) => (p.currentStock ?? 0) > (p.reorderLevel ?? 10));
      }
    }

    if (sortBy === "name") {
      result.sort((a, b) => a.productName.localeCompare(b.productName));
    } else if (sortBy === "price-asc") {
      result.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    } else if (sortBy === "stock") {
      result.sort((a, b) => (a.currentStock ?? 0) - (b.currentStock ?? 0));
    }

    return result;
  }, [products, searchQuery, categoryFilter, supplierFilter, statusFilter, sortBy]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.productId));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setFormData({
      productName: "",
      categoryId: "",
      supplierId: "",
      price: "",
      currentStock: "",
      reorderLevel: "30",
      expiryDate: "",
      imageUrl: "",
      description: "",
    });
    setEditingId(null);
  };

  const handleEditClick = (p: any) => {
    setEditingId(p.productId);
    setFormData({
      productName: p.productName || "",
      categoryId: String(p.categoryId || ""),
      supplierId: String(p.supplierId || ""),
      price: String(p.price || ""),
      currentStock: String(p.currentStock ?? "0"),
      reorderLevel: String(p.reorderLevel ?? "20"),
      expiryDate: p.expiryDate ? p.expiryDate.split("T")[0] : "",
      imageUrl: p.imageUrl || "",
      description: p.description || "",
    });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;
    try {
      await fetchApi(`/api/products/${id}`, { method: "DELETE" });
      loadAllData();
    } catch (err: any) {
      alert(err.message || "Failed to delete product");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const currentStockNum = Number(formData.currentStock || 0);
      const reorderLevelNum = Number(formData.reorderLevel || 10);

      const payload = {
        productName: formData.productName,
        price: formData.price,
        categoryId: Number(formData.categoryId),
        supplierId: Number(formData.supplierId),
        initialStock: currentStockNum,
        currentStock: currentStockNum,
        reorderLevel: reorderLevelNum,
        expiryDate: formData.expiryDate || null,
        imageUrl: formData.imageUrl || null,
        description: formData.description || null,
        isActive: true,
      };

      if (editingId) {
        await fetchApi(`/api/products/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await fetchApi("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      resetForm();
      loadAllData();
    } catch (err: any) {
      alert(err.message || "Operation failed");
    }
  };

  // a failed categories or suppliers request still leaves the product table usable
  const productsFailed = !!error && products.length === 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="The shop"
        title="Admin"
        accent="management"
        description="Manage products and inventory in your store. Add, update or remove products and maintain stock levels."
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard tone="forest" label="Inventory Value" value={productsFailed ? "—" : `₹${totalInventoryValue.toLocaleString("en-IN")}`} icon={<Layers />} loading={loading} />
        <StatCard label="Total Products" value={productsFailed ? "—" : totalProductsCount} icon={<Package />} loading={loading} />
        <StatCard label="Total Suppliers" value={totalSuppliersCount} icon={<Users />} loading={loading} />
        <StatCard tone="peach" label="Low Stock Products" value={productsFailed ? "—" : lowStockCount} icon={<AlertTriangle />} loading={loading} />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Product table */}
        <Card className="lg:col-span-8 xl:col-span-9">
          <CardHeader title="Product Inventory" description="View and manage all products in your store." />

          <div className="space-y-3 px-5 pb-4">
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name, category or supplier..."
            />
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <Select
                pill
                className="w-full"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </Select>
              <Select
                pill
                className="w-full"
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                aria-label="Filter by supplier"
              >
                <option value="all">All Suppliers</option>
                {suppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>
                    {s.supplierName}
                  </option>
                ))}
              </Select>
              <Select
                pill
                className="w-full"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by stock status"
              >
                <option value="all">All Status</option>
                <option value="in-stock">In Stock</option>
                <option value="low-stock">Low Stock</option>
              </Select>
              <Select
                pill
                className="w-full"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
              >
                <option value="name">Sort by: Name</option>
                <option value="price-asc">Sort by: Price (Low)</option>
                <option value="price-desc">Sort by: Price (High)</option>
                <option value="stock">Sort by: Stock</option>
              </Select>
            </div>
          </div>

          {loading && !products.length ? (
            <LoadingState label="Loading products..." rows={8} />
          ) : productsFailed ? (
            <ErrorState title="Could not load products" message={error} onRetry={loadAllData} />
          ) : (
            <Table minWidth={860}>
              <THead>
                <Th className="w-8">
                  <input
                    type="checkbox"
                    checked={
                      filteredProducts.length > 0 &&
                      selectedIds.length === filteredProducts.length
                    }
                    onChange={toggleSelectAll}
                    aria-label="Select all products"
                    className={checkboxClass}
                  />
                </Th>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th>Supplier</Th>
                <Th className="text-right">Price (₹)</Th>
                <Th className="text-right">Stock</Th>
                <Th className="text-right">Reorder at</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </THead>
              <TBody>
                {filteredProducts.map((p) => {
                  const isLow = Number(p.currentStock ?? 0) <= Number(p.reorderLevel ?? 10);
                  const isSelected = selectedIds.includes(p.productId);

                  return (
                    <Tr key={p.productId} selected={isSelected || editingId === p.productId}>
                      <Td className="py-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(p.productId)}
                          aria-label={`Select product ${p.productName}`}
                          className={checkboxClass}
                        />
                      </Td>
                      <Td className="py-2">
                        <div className="flex items-center gap-2.5">
                          <Thumb
                            src={
                              p.imageUrl ||
                              "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=100&q=80"
                            }
                            alt=""
                          />
                          <div>
                            <p className="max-w-[160px] truncate font-semibold text-stone-900" title={p.productName}>
                              {p.productName}
                            </p>
                            {p.packageSize && <p className="text-xs text-stone-500">{p.packageSize}</p>}
                          </div>
                        </div>
                      </Td>
                      <Td className="max-w-[110px] truncate py-2" title={p.categoryName}>{p.categoryName || "Grains"}</Td>
                      <Td className="max-w-[110px] truncate py-2" title={p.supplierName}>{p.supplierName || "Default Supplier"}</Td>
                      <Td className="py-2 text-right font-semibold text-stone-900">{parseFloat(p.price || "0")}</Td>
                      <Td className={`py-2 text-right font-semibold ${isLow ? "text-[#9C2F1B]" : "text-stone-900"}`}>
                        {p.currentStock ?? 0}
                      </Td>
                      <Td className="py-2 text-right">{p.reorderLevel ?? 10}</Td>
                      <Td className="py-2">
                        <StockBadge low={isLow} />
                      </Td>
                      <Td className="whitespace-nowrap py-2 text-right">
                        <IconButton label={`Edit ${p.productName}`} onClick={() => handleEditClick(p)}>
                          <Edit2 />
                        </IconButton>
                        <IconButton danger label={`Delete ${p.productName}`} onClick={() => handleDelete(p.productId)}>
                          <Trash2 />
                        </IconButton>
                      </Td>
                    </Tr>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <TableMessage colSpan={9}>
                    <EmptyState icon={Package} title="No products match your search or filter." />
                  </TableMessage>
                )}
              </TBody>
            </Table>
          )}
        </Card>

        {/* Add / edit form */}
        <div className="lg:col-span-4 xl:col-span-3">
          <FormCard
            title={editingId ? "Edit Product" : "Add New Product"}
            description={
              editingId ? "Update product details and stock level." : "Enter product details to add to inventory."
            }
            editing={editingId}
          >
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <Field label="Product Name" required>
              <input
                type="text"
                required
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                placeholder="Enter product name"
                className={inputClass}
              />
            </Field>
            <Field label="Category" required>
              <Select
                required
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              >
                <option value="" disabled>Select category</option>
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Supplier" required>
              <Select
                required
                value={formData.supplierId}
                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
              >
                <option value="" disabled>Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s.supplierId} value={s.supplierId}>
                    {s.supplierName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Price (₹)" required>
              <input
                type="number"
                step="0.01"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="Enter price"
                className={inputClass}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
            <Field label="Current Stock" required>
              <input
                type="number"
                required
                value={formData.currentStock}
                onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                placeholder="Enter current stock"
                className={inputClass}
              />
            </Field>
            <Field label="Reorder Level" required>
              <input
                type="number"
                required
                value={formData.reorderLevel}
                onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                placeholder="Enter reorder level"
                className={inputClass}
              />
            </Field>
            </div>
            <Field label="Expiry Date">
              <input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className={inputClass}
              />
            </Field>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-stone-700">Product Image</span>
              <div className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-stone-300 bg-[#FAF7F2] p-4 transition-colors hover:bg-[#F3EEE5]">
                <Upload className="h-5 w-5 text-stone-400" aria-hidden="true" />
                <span className="text-xs font-semibold text-stone-800">Upload image</span>
                <span className="text-[11px] text-stone-500">PNG, JPG up to 5MB</span>
              </div>
              <input
                type="text"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="Or paste image URL"
                aria-label="Product image URL"
                className={`${inputClass} mt-2`}
              />
            </div>

            <div className="flex gap-2 pt-1">
              <Button type="submit" className="flex-1">
                {editingId ? "Update Product" : "Add Product"}
              </Button>
              {editingId && (
                <Button variant="secondary" onClick={resetForm}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
          </FormCard>
        </div>
      </div>
    </div>
  );
}
