"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Box,
  Calendar,
  ChevronRight,
  FileSpreadsheet,
  PackageCheck,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Users,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { SalesTrendChart } from "@/components/admin/charts";
import {
  Card, CardHeader, CardLink, EmptyState, ErrorState, LoadingState, StatCard, StatusBadge, StockBadge, Table,
  TableMessage, TBody, Td, Th, THead, Thumb, Tr,
} from "@/components/admin/ui";

const QUICK_ACTIONS = [
  { href: "/admin/management", icon: PackageCheck, title: "Manage Products", text: "Add, update or remove products" },
  { href: "/admin/management", icon: RotateCcw, title: "Update Inventory", text: "Restock or modify stock levels" },
  { href: "/admin/orders", icon: FileSpreadsheet, title: "View Orders", text: "Track and manage all orders" },
  { href: "/admin/reports", icon: BarChart3, title: "View Reports", text: "Sales, inventory and customer insights" },
];

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [todayFormatted, setTodayFormatted] = useState("15 Oct 2026");

  useEffect(() => {
    const now = new Date();
    setTodayFormatted(
      now.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
  }, []);

  const loadDashboard = () => {
    setLoading(true);
    setError("");
    fetchApi<any>("/api/reports/dashboard")
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Dashboard data load error:", err);
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Real DB stats
  const totalProducts = data?.totalProducts ?? 0;
  const totalOrders = data?.totalOrders ?? 0;
  const totalCustomers = data?.totalCustomers ?? 0;
  const totalRevenue = data?.totalRevenue ? Number(data.totalRevenue).toLocaleString("en-IN") : "0";

  // Low stock products from real database
  const lowStockProducts: any[] = data?.lowStockItems && Array.isArray(data.lowStockItems)
    ? data.lowStockItems.slice(0, 5)
    : [];

  // Recent orders (from DB API)
  const recentOrders = data?.recentOrders?.length
    ? data.recentOrders.map((o: any) => ({
        id: `#${o.orderId}`,
        customer: o.customerName || "Customer",
        items: 1,
        amount: `₹${Number(o.totalAmount).toLocaleString("en-IN")}`,
        status: o.orderStatus,
        date: new Date(o.orderDate).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
      }))
    : [];

  // Orders not yet on their way are grouped as "Processing" here
  const statusLabel = (status: string) => (["Confirmed", "Pending"].includes(status) ? "Processing" : status);

  return (
    <div className="space-y-5">
      {/* Title band, in the landing page's forest */}
      <section className="forest-theme relative overflow-hidden rounded-[2rem] px-6 py-7 sm:px-8 sm:py-8">
        <div className="forest-aurora pointer-events-none absolute left-[75%] top-1/2 h-[220%] w-[60%] -translate-x-1/2 -translate-y-1/2 animate-forest-breathe rounded-[50%] blur-[60px]" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-widest text-[var(--forest-muted)]">Store team</span>
            <h1 className="mt-1.5 font-serif text-4xl tracking-tight sm:text-5xl">
              Admin <span className="inline-block italic text-[var(--forest-primary-soft)] animate-forest-word-in">dashboard</span>
            </h1>
            <p className="mt-2 text-sm text-[var(--forest-muted)]">
              Overview of your store&apos;s inventory, orders and sales.
            </p>
          </div>
          <p className="inline-flex items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-sm font-semibold sm:self-auto">
            <Calendar className="h-4 w-4 text-[var(--forest-primary-soft)]" aria-hidden="true" />
            <span className="font-normal text-[var(--forest-muted)]">Today</span> {todayFormatted}
          </p>
        </div>
      </section>

      {error ? (
        <Card>
          <ErrorState title="Could not load the dashboard" message={error} onRetry={loadDashboard} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard tone="forest" label="Total Revenue" value={`₹${totalRevenue}`} icon="₹" trend="↑ +18%" trendLabel="vs last week" loading={loading} />
            <StatCard label="Total Orders" value={totalOrders} icon={<Box />} trend="↑ +18%" trendLabel="vs last week" loading={loading} />
            <StatCard label="Total Customers" value={totalCustomers} icon={<Users />} trend="↑ +10%" trendLabel="vs last week" loading={loading} />
            <StatCard tone="peach" label="Total Products" value={totalProducts} icon={<ShoppingCart />} trend="↑ +12%" trendLabel="vs last week" loading={loading} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="flex flex-col lg:col-span-7">
              <CardHeader title="Sales Overview" description="Daily revenue, last 7 days" />
              {loading ? (
                <div role="status" aria-label="Loading sales" className="mx-5 mb-5 h-56 animate-pulse rounded-2xl bg-[#F1ECE2]/70" />
              ) : (
                <SalesTrendChart salesTrend={data?.salesTrend ?? []} />
              )}
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader title="Low Stock Products" action={<CardLink href="/admin/management">View All</CardLink>} />
              {loading ? (
                <LoadingState label="Loading low stock products..." rows={3} />
              ) : (
                <Table minWidth={420}>
                  <THead>
                    <Th>Product</Th>
                    <Th className="text-right">Stock</Th>
                    <Th className="text-right">Reorder at</Th>
                    <Th className="text-right">Status</Th>
                  </THead>
                  <TBody>
                    {lowStockProducts.length === 0 ? (
                      <TableMessage colSpan={4}>
                        <EmptyState icon={PackageCheck} title="All products are adequately stocked." />
                      </TableMessage>
                    ) : (
                      lowStockProducts.map((p: any, i: number) => {
                        const name = p.productName || p.name;
                        const currentStock = p.currentStock ?? p.stock;
                        const reorderLevel = p.reorderLevel ?? p.reorder;
                        const img = p.imageUrl || p.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=100&q=80";

                        return (
                          <Tr key={i}>
                            <Td className="py-2">
                              <div className="flex items-center gap-2.5">
                                <Thumb src={img} alt="" />
                                <span className="max-w-[150px] truncate font-semibold text-stone-900" title={name}>{name}</span>
                              </div>
                            </Td>
                            <Td className="py-2 text-right font-bold text-[#9C2F1B]">{currentStock}</Td>
                            <Td className="py-2 text-right">{reorderLevel}</Td>
                            <Td className="py-2 text-right">
                              <StockBadge low />
                            </Td>
                          </Tr>
                        );
                      })
                    )}
                  </TBody>
                </Table>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader title="Recent Orders" action={<CardLink href="/admin/orders">View All</CardLink>} />
              {loading ? (
                <LoadingState label="Loading recent orders..." rows={4} />
              ) : (
                <Table minWidth={640}>
                  <THead>
                    <Th>Order ID</Th>
                    <Th>Customer</Th>
                    <Th className="text-right">Items</Th>
                    <Th className="text-right">Total Amount</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Date</Th>
                  </THead>
                  <TBody>
                    {recentOrders.length === 0 ? (
                      <TableMessage colSpan={6}>
                        <EmptyState icon={ShoppingBag} title="No orders placed yet." />
                      </TableMessage>
                    ) : (
                      recentOrders.map((order: any, idx: number) => (
                        <Tr key={idx}>
                          <Td className="font-semibold text-stone-900">{order.id}</Td>
                          <Td className="font-medium text-stone-900">{order.customer}</Td>
                          <Td className="text-right">{order.items}</Td>
                          <Td className="text-right font-semibold text-stone-900">{order.amount}</Td>
                          <Td>
                            <StatusBadge status={statusLabel(order.status)} />
                          </Td>
                          <Td className="whitespace-nowrap text-right text-xs text-stone-500">{order.date}</Td>
                        </Tr>
                      ))
                    )}
                  </TBody>
                </Table>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader title="Quick Actions" />
              <div className="grid grid-cols-1 gap-2.5 px-5 pb-5 sm:grid-cols-2">
                {QUICK_ACTIONS.map(({ href, icon: Icon, title, text }) => (
                  <Link
                    key={title}
                    href={href}
                    className="group flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-[#FAF7F2] p-3.5 transition-colors hover:border-[#215E3F]/40 hover:bg-[#EFF5ED] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D38]"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#E7F2E4] text-[#1E4D38] transition-colors group-hover:bg-[#1E4D38] group-hover:text-white">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-stone-900">{title}</span>
                      <span className="block text-xs text-stone-500">{text}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1E4D38]" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
