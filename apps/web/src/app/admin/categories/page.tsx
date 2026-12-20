"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Edit2, LayoutGrid, Trash2 } from "lucide-react";
import {
  Button, Card, EmptyState, ErrorState, Field, FormCard, IconButton, inputClass, LoadingState, PageHeader, Table,
  TableMessage, TBody, Td, Th, THead, Tr,
} from "@/components/admin/ui";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isEditing, setIsEditing] = useState<any>(null);
  const [categoryName, setCategoryName] = useState("");

  const loadCategories = () => {
    setLoading(true);
    setError("");
    fetchApi<any[]>("/api/categories")
      .then(setCategories)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await fetchApi(`/api/categories/${isEditing.categoryId}`, {
          method: "PATCH",
          body: JSON.stringify({ categoryName }),
        });
      } else {
        await fetchApi("/api/categories", {
          method: "POST",
          body: JSON.stringify({ categoryName }),
        });
      }
      setCategoryName("");
      setIsEditing(null);
      loadCategories();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    try {
      await fetchApi(`/api/categories/${id}`, { method: "DELETE" });
      loadCategories();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="The shop"
        title="Product"
        accent="categories"
        description="The aisles shoppers browse on the storefront."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          {loading ? (
            <LoadingState label="Loading categories..." />
          ) : error ? (
            <ErrorState title="Could not load categories" message={error} onRetry={loadCategories} />
          ) : (
            <Table minWidth={320}>
              <THead>
                <Th className="w-20">ID</Th>
                <Th>Name</Th>
                <Th className="text-right">Actions</Th>
              </THead>
              <TBody>
                {categories.map((cat) => (
                  <Tr key={cat.categoryId} selected={isEditing?.categoryId === cat.categoryId}>
                    <Td className="text-stone-500">#{cat.categoryId}</Td>
                    <Td className="font-semibold text-stone-900">{cat.categoryName}</Td>
                    <Td className="whitespace-nowrap text-right">
                      <IconButton
                        label={`Edit ${cat.categoryName}`}
                        onClick={() => { setIsEditing(cat); setCategoryName(cat.categoryName); }}
                      >
                        <Edit2 />
                      </IconButton>
                      <IconButton danger label={`Delete ${cat.categoryName}`} onClick={() => handleDelete(cat.categoryId)}>
                        <Trash2 />
                      </IconButton>
                    </Td>
                  </Tr>
                ))}
                {categories.length === 0 && (
                  <TableMessage colSpan={3}>
                    <EmptyState icon={LayoutGrid} title="No categories found." description="Add your first one with the form." />
                  </TableMessage>
                )}
              </TBody>
            </Table>
          )}
        </Card>

        <div className="lg:sticky lg:top-24">
          <FormCard title={isEditing ? "Edit Category" : "Add New Category"} editing={isEditing?.categoryId}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Field label="Category Name">
                <input
                  type="text"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className={inputClass}
                  required
                />
              </Field>
              <div className="flex gap-2 pt-1">
                <Button type="submit" className="flex-1">
                  {isEditing ? "Save Changes" : "Create"}
                </Button>
                {isEditing && (
                  <Button variant="secondary" onClick={() => { setIsEditing(null); setCategoryName(""); }}>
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
