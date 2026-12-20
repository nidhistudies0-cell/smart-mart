"use client";

import { useEffect, useState } from "react";
import { Box, Calendar, Receipt, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { CATEGORY_COLORS, DonutChart, SalesTrendChart, STATUS_COLORS } from "@/components/admin/charts";
import {
  Card, CardHeader, CardLink, EmptyState, ErrorState, LoadingState, PageHeader, StatCard, StatusBadge, Table,
  TableMessage, TBody, Td, Th, THead, Thumb, Tr,
} from "@/components/admin/ui";

export default function AdminReportsPage() {
  const [data, setData] = useState<any>(null);
  const [salesData, setSalesData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = () => {
    setLoading(true);
    setError("");
    Promise.all([
      fetchApi<any>("/api/reports/dashboard").catch((err) => {
        setError(err.message);
        return null;
      }),
      fetchApi<any[]>("/api/reports/sales").catch(() => []),
    ])
      .then(([dash, sales]) => {
        setData(dash);
        setSalesData(sales || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReports();
  }, []);

  const rawRevenue = Number(data?.totalRevenue ?? 0);
  const totalRevenue = rawRevenue.toLocaleString("en-IN");
  const totalOrders = data?.totalOrders ?? 0;
  const totalCustomers = data?.totalCustomers ?? 0;
  const averageOrderValue = totalOrders > 0 ? Math.round(rawRevenue / totalOrders) : 0;

  // Real Category distribution data from DB
  const dbCategorySales: any[] = data?.categorySales ?? [];
  const totalCatRevenue = dbCategorySales.reduce((acc, c) => acc + Number(c.totalRevenue || 0), 0);
  
  const categorySales = dbCategorySales.length > 0
    ? dbCategorySales.map((c, i) => {
        const amt = Number(c.totalRevenue || 0);
        const pct = totalCatRevenue > 0 ? Math.round((amt / totalCatRevenue) * 100) : 0;
        return {
          name: c.categoryName || "Other",
          value: `₹${amt.toLocaleString("en-IN")}`,
          pct,
          color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
        };
      })
    : [];

  // Real Order status distribution from DB
  const dbStatuses: any[] = data?.ordersByStatus ?? [];
  const totalDbStatusOrders = dbStatuses.reduce((acc, s) => acc + Number(s.count || 0), 0);
  const orderStatuses = dbStatuses.length > 0
    ? dbStatuses.map((st) => {
        const count = Number(st.count || 0);
        const pct = totalDbStatusOrders > 0 ? Math.round((count / totalDbStatusOrders) * 100) : 0;
        return {
          name: st.status,
          value: String(count),
          pct,
          color: STATUS_COLORS[st.status] || "#8C857B",
        };
      })
    : [];

  // Real Top selling products from DB
  const topProducts: any[] = (data?.topProducts ?? []).map((p: any, idx: number) => ({
    rank: idx + 1,
    name: p.productName,
    category: p.categoryName,
    units: Number(p.unitsSold || 0),
    revenue: `₹${Number(p.revenue || 0).toLocaleString("en-IN")}`,
    image: p.imageUrl || "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80",
  }));

  // Recent Orders table from real database query
  const recentOrders = data?.recentOrders && data.recentOrders.length > 0
    ? data.recentOrders.map((o: any) => ({
        id: `#${o.orderId}`,
        customer: o.customerName || "Customer",
        amount: Number(o.totalAmount).toLocaleString("en-IN"),
        status: o.orderStatus,
        date: new Date(o.orderDate).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }),
      }))
    : [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="How the store is doing"
        title="Reports &"
        accent="analytics"
        description="Get insights into your store's sales, inventory and customer activity."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-stone-200/70 bg-[#F3EEE5] px-4 py-2 text-xs font-semibold text-stone-800">
            <Calendar className="h-4 w-4 text-[#1E4D38]" aria-hidden="true" /> Last 30 Days
          </span>
        }
      />

      {error ? (
        <Card>
          <ErrorState title="Could not load reports" message={error} onRetry={loadReports} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard tone="forest" label="Total Revenue" value={`₹${totalRevenue}`} icon="₹" trend="↑ 18%" trendLabel="vs previous month" loading={loading} />
            <StatCard label="Total Orders" value={totalOrders} icon={<Box />} trend="↑ 12%" trendLabel="vs previous month" loading={loading} />
            <StatCard label="Total Customers" value={totalCustomers} icon={<Users />} trend="↑ 10%" trendLabel="vs previous month" loading={loading} />
            <StatCard tone="peach" label="Average Order Value" value={`₹${averageOrderValue}`} icon={<Receipt />} trend="↑ 8%" trendLabel="vs previous month" loading={loading} />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="flex flex-col lg:col-span-7">
              <CardHeader title="Sales Trend" description="Total revenue for the last 7 days." />
              {loading ? <ChartLoading label="Loading sales trend" /> : <SalesTrendChart salesTrend={data?.salesTrend ?? []} />}
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader title="Category-wise Sales" description="Sales distribution across product categories." />
              {loading ? (
                <ChartLoading label="Loading category sales" />
              ) : (
                <DonutChart
                  items={categorySales}
                  total={`₹${totalCatRevenue.toLocaleString("en-IN")}`}
                  totalLabel="Total Sales"
                  emptyText="No category sales recorded yet."
                />
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader title="Top Selling Products" description="Products with highest units sold." />
              {loading ? (
                <LoadingState label="Loading top products..." />
              ) : (
                <Table minWidth={560}>
                  <THead>
                    <Th className="w-10">#</Th>
                    <Th>Product</Th>
                    <Th>Category</Th>
                    <Th className="text-right">Units Sold</Th>
                    <Th className="text-right">Revenue (₹)</Th>
                  </THead>
                  <TBody>
                    {topProducts.length === 0 ? (
                      <TableMessage colSpan={5}>
                        <EmptyState icon={TrendingUp} title="No product sales recorded yet." />
                      </TableMessage>
                    ) : (
                      topProducts.map((p) => (
                        <Tr key={p.rank}>
                          <Td className="font-semibold text-stone-500">{p.rank}.</Td>
                          <Td>
                            <div className="flex items-center gap-2.5">
                              <Thumb src={p.image} alt="" />
                              <span className="font-semibold text-stone-900">{p.name}</span>
                            </div>
                          </Td>
                          <Td>{p.category}</Td>
                          <Td className="text-right font-semibold text-stone-900">{p.units}</Td>
                          <Td className="text-right font-semibold text-stone-900">{p.revenue}</Td>
                        </Tr>
                      ))
                    )}
                  </TBody>
                </Table>
              )}
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader title="Order Status Overview" description="Distribution of order statuses." />
              {loading ? (
                <ChartLoading label="Loading order statuses" />
              ) : (
                <DonutChart
                  items={orderStatuses}
                  total={String(totalDbStatusOrders)}
                  totalLabel="Total Orders"
                  emptyText="No orders recorded yet."
                />
              )}
            </Card>
          </div>

          <Card>
            <CardHeader title="Recent Orders" action={<CardLink href="/admin/orders">View All</CardLink>} />
            {loading ? (
              <LoadingState label="Loading recent orders..." />
            ) : (
              <Table minWidth={600}>
                <THead>
                  <Th>Order ID</Th>
                  <Th>Customer</Th>
                  <Th className="text-right">Amount (₹)</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Date</Th>
                </THead>
                <TBody>
                  {recentOrders.length === 0 ? (
                    <TableMessage colSpan={5}>
                      <EmptyState icon={ShoppingBag} title="No orders recorded yet." />
                    </TableMessage>
                  ) : (
                    recentOrders.map((ord: any, idx: number) => (
                      <Tr key={idx}>
                        <Td className="font-semibold text-stone-900">{ord.id}</Td>
                        <Td className="font-medium text-stone-900">{ord.customer}</Td>
                        <Td className="text-right font-semibold text-stone-900">{ord.amount}</Td>
                        <Td>
                          <StatusBadge status={ord.status} />
                        </Td>
                        <Td className="whitespace-nowrap text-right text-xs text-stone-500">{ord.date}</Td>
                      </Tr>
                    ))
                  )}
                </TBody>
              </Table>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function ChartLoading({ label }: { label: string }) {
  return <div role="status" aria-label={label} className="mx-5 mb-5 h-40 animate-pulse rounded-2xl bg-[#F1ECE2]/70" />;
}
