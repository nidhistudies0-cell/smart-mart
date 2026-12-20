"use client";

import React, { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { ChevronDown, ShoppingBag } from "lucide-react";
import {
  Card, Eyebrow, EmptyState, ErrorState, IconButton, LoadingState, PageHeader, StatusSelect, Table, TableInset,
  TableMessage, TBody, Td, Th, THead, Tr,
} from "@/components/admin/ui";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [detailsError, setDetailsError] = useState("");

  const loadOrders = () => {
    setLoading(true);
    setError("");
    fetchApi<any[]>("/api/orders")
      .then(setOrders)
      .catch((err) => {
        console.error(err);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const toggleExpand = async (orderId: number) => {
    if (expandedId === orderId) {
      setExpandedId(null);
      setOrderDetails(null);
      return;
    }
    setExpandedId(orderId);
    setOrderDetails(null);
    setDetailsError("");
    try {
      const details = await fetchApi(`/api/orders/${orderId}`);
      setOrderDetails(details);
    } catch (err: any) {
      console.error(err);
      setDetailsError(err.message);
    }
  };

  const handleStatusChange = async (orderId: number, status: string) => {
    try {
      await fetchApi(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ orderStatus: status }),
      });
      loadOrders();
      if (expandedId === orderId) {
        const details = await fetchApi(`/api/orders/${orderId}`);
        setOrderDetails(details);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fulfilment"
        title="Customer"
        accent="orders"
        description="Change a status right in the table, or open an order for its items and payment."
      />

      <Card>
        {loading ? (
          <LoadingState label="Loading orders..." />
        ) : error ? (
          <ErrorState title="Could not load orders" message={error} onRetry={loadOrders} />
        ) : (
          <Table minWidth={720}>
            <THead>
              <Th>Order ID / Date</Th>
              <Th>Customer</Th>
              <Th>Total</Th>
              <Th>Status</Th>
              <Th className="text-right">Details</Th>
            </THead>
            <TBody>
              {orders.map((order) => {
                const expanded = expandedId === order.orderId;
                const nextStatuses = ALLOWED_TRANSITIONS[order.orderStatus] ?? [];
                return (
                  <React.Fragment key={order.orderId}>
                    <Tr selected={expanded}>
                      <Td>
                        <div className="font-semibold text-stone-900">#{order.orderId}</div>
                        <div className="text-xs text-stone-500">{new Date(order.orderDate).toLocaleString()}</div>
                      </Td>
                      <Td>
                        <div className="font-semibold text-stone-900">{order.customerName}</div>
                        <div className="text-xs text-stone-500">{order.customerEmail}</div>
                      </Td>
                      <Td className="font-semibold text-stone-900">
                        ₹{Number(order.totalAmount).toLocaleString("en-IN")}
                      </Td>
                      <Td>
                        <StatusSelect
                          status={order.orderStatus}
                          options={["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"].filter(
                            (statusOption) => statusOption === order.orderStatus || nextStatuses.includes(statusOption)
                          )}
                          disabled={nextStatuses.length === 0}
                          onChange={(e) => handleStatusChange(order.orderId, e.target.value)}
                          aria-label={`Status of order #${order.orderId}`}
                        />
                      </Td>
                      <Td className="text-right">
                        <IconButton
                          label={`${expanded ? "Hide" : "Show"} details of order #${order.orderId}`}
                          aria-expanded={expanded}
                          onClick={() => toggleExpand(order.orderId)}
                        >
                          <ChevronDown className={`transition-transform ${expanded ? "rotate-180" : ""}`} />
                        </IconButton>
                      </Td>
                    </Tr>
                    {expanded && (
                      <tr className="bg-[#FAF7F2]">
                        <td colSpan={5}>
                          <TableInset>
                            {orderDetails ? (
                              <OrderDetails details={orderDetails} />
                            ) : detailsError ? (
                              <p role="alert" className="px-5 py-6 text-center text-sm text-[#9C2F1B]">
                                Could not load this order: {detailsError}
                              </p>
                            ) : (
                              <p role="status" className="animate-pulse px-5 py-6 text-center text-sm text-stone-500">
                                Loading details...
                              </p>
                            )}
                          </TableInset>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {orders.length === 0 && (
                <TableMessage colSpan={5}>
                  <EmptyState icon={ShoppingBag} title="No orders found." description="New orders show up here as shoppers check out." />
                </TableMessage>
              )}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

const detailBox = "rounded-2xl border border-stone-200/80 bg-white text-sm";

function OrderDetails({ details }: { details: any }) {
  return (
    <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
      <div>
        <Eyebrow className="mb-2">Order Items</Eyebrow>
        <ul className={`${detailBox} divide-y divide-stone-100`}>
          {details.items.map((item: any) => (
            <li key={item.orderDetailId} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="font-medium text-stone-900">
                {item.productName} <span className="font-normal text-stone-500">x{item.quantity}</span>
              </span>
              <span className="font-semibold text-stone-900">
                ₹{(Number(item.unitPrice) * item.quantity).toLocaleString("en-IN")}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-4">
        <div>
          <Eyebrow className="mb-2">Shipping Details</Eyebrow>
          <div className={`${detailBox} px-4 py-3 text-stone-600`}>
            {details.shippingAddress || "No shipping address provided."}
          </div>
        </div>
        <div>
          <Eyebrow className="mb-2">Payment Information</Eyebrow>
          <div className={`${detailBox} px-4 py-3`}>
            {details.payment ? (
              <dl className="space-y-1.5 [&>div]:flex [&>div]:justify-between [&_dt]:text-stone-500">
                <div>
                  <dt>Method</dt>
                  <dd className="font-medium text-stone-900">{details.payment.paymentMethod}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd className={`font-medium ${details.payment.paymentStatus === "Completed" ? "text-[#215E3F]" : "text-[#8A431B]"}`}>
                    {details.payment.paymentStatus}
                  </dd>
                </div>
                <div>
                  <dt>Amount Paid</dt>
                  <dd className="font-medium text-stone-900">₹{Number(details.payment.amount).toLocaleString("en-IN")}</dd>
                </div>
              </dl>
            ) : (
              <span className="text-stone-500">No payment record found.</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
