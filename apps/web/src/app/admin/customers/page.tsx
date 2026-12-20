"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { Mail, MapPin, Phone, Users } from "lucide-react";
import {
  Card, EmptyState, ErrorState, LoadingState, PageHeader, SearchInput, Table, TableMessage, TBody, Td, Th, THead, Tr,
} from "@/components/admin/ui";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadData = () => {
    setLoading(true);
    setError("");
    fetchApi<any[]>(`/api/customers${search ? `?search=${encodeURIComponent(search)}` : ""}`)
      .then(setCustomers)
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      loadData();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="Your"
        accent="customers"
        description="Everyone with a SmartMart account, and how to reach them."
        actions={
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers..."
            className="w-full sm:w-80"
          />
        }
      />

      <Card>
        {loading && !customers.length ? (
          <LoadingState label="Loading customers..." />
        ) : error ? (
          <ErrorState title="Could not load customers" message={error} onRetry={loadData} />
        ) : (
          <Table minWidth={760}>
            <THead>
              <Th>Customer Details</Th>
              <Th>Contact</Th>
              <Th>Address</Th>
              <Th>Joined</Th>
            </THead>
            <TBody>
              {customers.map((c) => (
                <Tr key={c.customerId}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#E7F2E4] text-sm font-bold text-[#1E4D38]">
                        {c.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <div className="font-semibold text-stone-900">{c.name}</div>
                        <div className="text-xs text-stone-500">ID: #{c.customerId}</div>
                      </div>
                    </div>
                  </Td>
                  <Td className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" /> {c.email}
                    </div>
                    {c.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" /> {c.phone}
                      </div>
                    )}
                  </Td>
                  <Td className="max-w-xs">
                    {c.address ? (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-stone-400" aria-hidden="true" />
                        <span className="truncate" title={c.address}>{c.address}</span>
                      </div>
                    ) : (
                      <span className="text-stone-500">No address provided</span>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">{new Date(c.createdAt).toLocaleDateString()}</Td>
                </Tr>
              ))}
              {customers.length === 0 && (
                <TableMessage colSpan={4}>
                  <EmptyState
                    icon={Users}
                    title={search ? `No customers found matching "${search}"` : "No customers yet"}
                    description={search ? "Try a different search." : "Shoppers appear here once they sign up."}
                  />
                </TableMessage>
              )}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
