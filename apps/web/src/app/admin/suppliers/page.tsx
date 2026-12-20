"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Edit2, Trash2, Truck } from "lucide-react";
import {
  Button, Card, EmptyState, ErrorState, Field, FormCard, IconButton, inputClass, LoadingState, PageHeader, Table,
  TableMessage, TBody, Td, Th, THead, Tr,
} from "@/components/admin/ui";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    supplierName: "",
    contactNumber: "",
    email: "",
    address: ""
  });

  const loadSuppliers = () => {
    setLoading(true);
    setError("");
    fetchApi<any[]>("/api/suppliers")
      .then(setSuppliers)
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await fetchApi(`/api/suppliers/${isEditing.supplierId}`, {
          method: "PATCH",
          body: JSON.stringify(formData),
        });
      } else {
        await fetchApi("/api/suppliers", {
          method: "POST",
          body: JSON.stringify(formData),
        });
      }
      resetForm();
      loadSuppliers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this supplier?")) return;
    try {
      await fetchApi(`/api/suppliers/${id}`, { method: "DELETE" });
      loadSuppliers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const resetForm = () => {
    setIsEditing(null);
    setFormData({ supplierName: "", contactNumber: "", email: "", address: "" });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stockroom"
        title="Your"
        accent="suppliers"
        description="The companies that keep the shelves full."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          {loading ? (
            <LoadingState label="Loading suppliers..." />
          ) : error ? (
            <ErrorState title="Could not load suppliers" message={error} onRetry={loadSuppliers} />
          ) : (
            <Table minWidth={520}>
              <THead>
                <Th>Supplier</Th>
                <Th>Contact</Th>
                <Th className="text-right">Actions</Th>
              </THead>
              <TBody>
                {suppliers.map((sup) => (
                  <Tr key={sup.supplierId} selected={isEditing?.supplierId === sup.supplierId}>
                    <Td>
                      <div className="font-semibold text-stone-900">{sup.supplierName}</div>
                      <div className="max-w-[240px] truncate text-xs text-stone-500" title={sup.address || undefined}>
                        {sup.address || "No address provided"}
                      </div>
                    </Td>
                    <Td>
                      <div className="text-stone-900">{sup.contactNumber}</div>
                      <div className="text-xs text-stone-500">{sup.email}</div>
                    </Td>
                    <Td className="whitespace-nowrap text-right">
                      <IconButton
                        label={`Edit ${sup.supplierName}`}
                        onClick={() => {
                          setIsEditing(sup);
                          setFormData({
                            supplierName: sup.supplierName,
                            contactNumber: sup.contactNumber,
                            email: sup.email || "",
                            address: sup.address || ""
                          });
                        }}
                      >
                        <Edit2 />
                      </IconButton>
                      <IconButton danger label={`Delete ${sup.supplierName}`} onClick={() => handleDelete(sup.supplierId)}>
                        <Trash2 />
                      </IconButton>
                    </Td>
                  </Tr>
                ))}
                {suppliers.length === 0 && (
                  <TableMessage colSpan={3}>
                    <EmptyState icon={Truck} title="No suppliers found." description="Add your first one with the form." />
                  </TableMessage>
                )}
              </TBody>
            </Table>
          )}
        </Card>

        <div className="lg:sticky lg:top-24">
          <FormCard title={isEditing ? "Edit Supplier" : "Add New Supplier"} editing={isEditing?.supplierId}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Supplier Name" required>
                <input
                  type="text"
                  value={formData.supplierName}
                  onChange={(e) => setFormData({...formData, supplierName: e.target.value})}
                  className={inputClass}
                  required
                />
              </Field>
              <Field label="Contact Number" required>
                <input
                  type="text"
                  value={formData.contactNumber}
                  onChange={(e) => setFormData({...formData, contactNumber: e.target.value})}
                  className={inputClass}
                  required
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className={inputClass}
                />
              </Field>
              <Field label="Address">
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className={`${inputClass} resize-none`}
                  rows={3}
                />
              </Field>
              <div className="flex gap-2 pt-1">
                <Button type="submit" className="flex-1">
                  {isEditing ? "Save Changes" : "Create Supplier"}
                </Button>
                {isEditing && (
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
