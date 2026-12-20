"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { ClipboardList, Plus, Trash2 } from "lucide-react";
import {
  Button, Card, EmptyState, ErrorState, Field, FormCard, IconButton, inlineInputClass, inputClass, LoadingState,
  PageHeader, Select, StatusBadge, Table, TableMessage, TBody, Td, Th, THead, Tr,
} from "@/components/admin/ui";

export default function SupplierOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // For the create modal/form
  const [showCreate, setShowCreate] = useState(false);
  const [newOrder, setNewOrder] = useState({ supplierId: "", notes: "" });
  const [items, setItems] = useState<{ productId: string; quantity: string; unitCost: string }[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [ordRes, supRes, prodRes] = await Promise.all([
        fetchApi<any[]>("/api/supplier-orders"),
        fetchApi<any[]>("/api/suppliers"),
        fetchApi<any[]>("/api/products/admin")
      ]);
      setOrders(ordRes);
      setSuppliers(supRes);
      setProducts(prodRes);
    } catch (err: any) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetchApi("/api/supplier-orders", {
        method: "POST",
        body: JSON.stringify({
          supplierId: Number(newOrder.supplierId),
          notes: newOrder.notes,
          items: items.map(i => ({ productId: Number(i.productId), quantity: Number(i.quantity), unitCost: Number(i.unitCost) }))
        }),
      });
      setShowCreate(false);
      setNewOrder({ supplierId: "", notes: "" });
      setItems([]);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReceive = async (id: number) => {
    if (!confirm("Mark as received? This will update inventory stock.")) return;
    try {
      await fetchApi(`/api/supplier-orders/${id}/receive`, { method: "PATCH" });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCancel = async (id: number) => {
    if (!confirm("Cancel this purchase order?")) return;
    try {
      await fetchApi(`/api/supplier-orders/${id}/cancel`, { method: "PATCH" });
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stockroom"
        title="Supplier purchase"
        accent="orders"
        description="Restock from suppliers. Receiving an order adds its items to inventory."
        actions={
          <Button variant={showCreate ? "secondary" : "primary"} onClick={() => setShowCreate(!showCreate)}>
            {showCreate ? "Cancel" : <><Plus className="h-4 w-4" /> New PO</>}
          </Button>
        }
      />

      {showCreate && (
        <FormCard title="Create Purchase Order">
          <form onSubmit={handleCreate} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Supplier" required>
                <Select
                  value={newOrder.supplierId}
                  onChange={(e) => setNewOrder({...newOrder, supplierId: e.target.value})}
                  required
                >
                  <option value="" disabled>Select a supplier...</option>
                  {suppliers.map(s => <option key={s.supplierId} value={s.supplierId}>{s.supplierName}</option>)}
                </Select>
              </Field>
              <Field label="Notes">
                <input
                  type="text"
                  value={newOrder.notes}
                  onChange={(e) => setNewOrder({...newOrder, notes: e.target.value})}
                  className={inputClass}
                  placeholder="Optional notes"
                />
              </Field>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  Order Items<span className="text-[#B5432A]"> *</span>
                </span>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => setItems([...items, { productId: "", quantity: "1", unitCost: "0.00" }])}
                >
                  <Plus className="h-3.5 w-3.5" /> Add Item
                </Button>
              </div>
              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={idx} className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200/80 bg-[#FAF7F2] p-2.5">
                    <Select
                      value={item.productId}
                      onChange={(e) => {
                        const newItems = [...items];
                        newItems[idx].productId = e.target.value;
                        setItems(newItems);
                      }}
                      wrapperClassName="w-full min-w-0 sm:w-auto sm:flex-1"
                      className="rounded-lg py-1.5"
                      aria-label="Product"
                      required
                    >
                      <option value="" disabled>Select product...</option>
                      {products.filter(p => !newOrder.supplierId || p.supplierId === Number(newOrder.supplierId)).map(p => (
                        <option key={p.productId} value={p.productId}>{p.productName}</option>
                      ))}
                    </Select>
                    <input
                      type="number" min="1" placeholder="Qty" aria-label="Quantity"
                      value={item.quantity} onChange={(e) => { const n=[...items]; n[idx].quantity=e.target.value; setItems(n); }}
                      className={`${inlineInputClass} min-w-0 flex-1 sm:w-20 sm:flex-none`} required
                    />
                    <input
                      type="number" step="0.01" min="0" placeholder="Unit Cost" aria-label="Unit cost"
                      value={item.unitCost} onChange={(e) => { const n=[...items]; n[idx].unitCost=e.target.value; setItems(n); }}
                      className={`${inlineInputClass} min-w-0 flex-1 sm:w-28 sm:flex-none`} required
                    />
                    <IconButton danger label="Remove item" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                      <Trash2 />
                    </IconButton>
                  </div>
                ))}
                {items.length === 0 && (
                  <p className="rounded-2xl border border-dashed border-stone-300 px-4 py-5 text-center text-sm text-stone-500">
                    No items added. Use &quot;Add Item&quot; above.
                  </p>
                )}
              </div>
            </div>

            <Button type="submit" disabled={items.length === 0} className="w-full">
              Submit Purchase Order
            </Button>
          </form>
        </FormCard>
      )}

      <Card>
        {loading ? (
          <LoadingState label="Loading purchase orders..." />
        ) : error ? (
          <ErrorState title="Could not load purchase orders" message={error} onRetry={loadData} />
        ) : (
          <Table minWidth={680}>
            <THead>
              <Th>PO ID / Date</Th>
              <Th>Supplier</Th>
              <Th>Total Cost</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {orders.map((po) => (
                <Tr key={po.supplierOrderId}>
                  <Td>
                    <div className="font-semibold text-stone-900">PO #{po.supplierOrderId}</div>
                    <div className="text-xs text-stone-500">{new Date(po.orderDate).toLocaleDateString()}</div>
                  </Td>
                  <Td className="font-medium text-stone-900">{po.supplierName}</Td>
                  <Td className="font-semibold text-stone-900">${Number(po.totalCost).toFixed(2)}</Td>
                  <Td>
                    <StatusBadge status={po.status} />
                  </Td>
                  <Td className="text-right">
                    {po.status === 'Pending' && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="soft" onClick={() => handleReceive(po.supplierOrderId)}>
                          Receive
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleCancel(po.supplierOrderId)}>
                          Cancel
                        </Button>
                      </div>
                    )}
                  </Td>
                </Tr>
              ))}
              {orders.length === 0 && (
                <TableMessage colSpan={5}>
                  <EmptyState icon={ClipboardList} title="No purchase orders found." description='Start one with "New PO".' />
                </TableMessage>
              )}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
