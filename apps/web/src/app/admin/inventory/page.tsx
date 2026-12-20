"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Package } from "lucide-react";
import {
  Button, Card, EmptyState, ErrorState, inlineInputClass, LoadingState, PageHeader, StockBadge, Table, TableMessage,
  TBody, Td, Th, THead, Tr,
} from "@/components/admin/ui";

export default function InventoryPage() {
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [stock, setStock] = useState("");
  const [reorder, setReorder] = useState("");

  const loadData = () => {
    setLoading(true);
    setError("");
    fetchApi<any[]>("/api/inventory")
      .then(setInventory)
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (productId: number) => {
    try {
      await fetchApi(`/api/inventory/${productId}`, {
        method: "PATCH",
        body: JSON.stringify({ currentStock: Number(stock), reorderLevel: Number(reorder) }),
      });
      setEditingId(null);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stockroom"
        title="Inventory"
        accent="management"
        description="Current stock against the level where each product needs reordering."
      />

      <Card>
        {loading ? (
          <LoadingState label="Loading inventory..." />
        ) : error ? (
          <ErrorState title="Could not load inventory" message={error} onRetry={loadData} />
        ) : (
          <Table minWidth={720}>
            <THead>
              <Th>Product</Th>
              <Th>Status</Th>
              <Th>Current Stock</Th>
              <Th>Reorder Level</Th>
              <Th className="text-right">Actions</Th>
            </THead>
            <TBody>
              {inventory.map((inv) => {
                const isLowStock = inv.currentStock <= inv.reorderLevel;
                const isEditing = editingId === inv.productId;

                return (
                  <Tr key={inv.productId} selected={isEditing}>
                    <Td>
                      <div className="font-semibold text-stone-900">{inv.productName}</div>
                      <div className="text-xs text-stone-500">{inv.categoryName} • {inv.supplierName}</div>
                    </Td>
                    <Td>
                      <StockBadge low={isLowStock} />
                    </Td>
                    <Td>
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          value={stock}
                          onChange={(e) => setStock(e.target.value)}
                          aria-label={`Current stock of ${inv.productName}`}
                          className={`${inlineInputClass} w-20`}
                        />
                      ) : (
                        <span className={`font-semibold ${isLowStock ? "text-[#9C2F1B]" : "text-stone-900"}`}>{inv.currentStock}</span>
                      )}
                    </Td>
                    <Td>
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          value={reorder}
                          onChange={(e) => setReorder(e.target.value)}
                          aria-label={`Reorder level of ${inv.productName}`}
                          className={`${inlineInputClass} w-20`}
                        />
                      ) : (
                        inv.reorderLevel
                      )}
                    </Td>
                    <Td className="text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" onClick={() => handleSave(inv.productId)}>
                            Save
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="soft"
                          onClick={() => {
                            setEditingId(inv.productId);
                            setStock(String(inv.currentStock));
                            setReorder(String(inv.reorderLevel));
                          }}
                        >
                          Update
                        </Button>
                      )}
                    </Td>
                  </Tr>
                );
              })}
              {inventory.length === 0 && (
                <TableMessage colSpan={5}>
                  <EmptyState icon={Package} title="No inventory found." description="Stock appears here once products are added." />
                </TableMessage>
              )}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
