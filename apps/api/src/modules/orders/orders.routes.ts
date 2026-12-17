import { Router } from "express";
import { db, orders, orderDetails, product, customer, user, payment, inventory, eq, ne, asc, desc, and, sql } from "@smartmart/db";
import { requireAuth, requireAdmin, requireCustomer } from "../../middleware/auth.js";
import { badRequest, notFound, forbidden } from "../../utils/httpError.js";

const router = Router();

const VALID_ORDER_STATUSES = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"] as const;
type ValidOrderStatus = (typeof VALID_ORDER_STATUSES)[number];

const ALLOWED_ADMIN_TRANSITIONS: Record<ValidOrderStatus, ValidOrderStatus[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: [],
};

const CUSTOMER_CANCELLABLE_STATUSES = new Set<ValidOrderStatus>(["Pending", "Confirmed"]);

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function restoreStockAndUpdatePaymentOnCancel(tx: DbTx, orderId: number) {
  const items = await tx
    .select({
      productId: orderDetails.productId,
      quantity: orderDetails.quantity,
    })
    .from(orderDetails)
    .where(eq(orderDetails.orderId, orderId));

  for (const item of items) {
    await tx
      .update(inventory)
      .set({
        currentStock: sql`${inventory.currentStock} + ${item.quantity}`,
        lastUpdated: new Date(),
      })
      .where(eq(inventory.productId, item.productId));
  }

  const [pay] = await tx
    .select({
      paymentId: payment.paymentId,
      paymentStatus: payment.paymentStatus,
    })
    .from(payment)
    .where(eq(payment.orderId, orderId))
    .limit(1);

  if (pay && (pay.paymentStatus === "Completed" || pay.paymentStatus === "Pending")) {
    await tx
      .update(payment)
      .set({
        paymentStatus: pay.paymentStatus === "Completed" ? "Refunded" : "Failed",
      })
      .where(eq(payment.paymentId, pay.paymentId));
  }
}

// GET /api/orders?status=&customerId=&mine=true
// Customers see only their own orders. Admins see all orders (or one customer's
// via customerId) — unless mine=true, which the storefront's "My orders" page
// sends so an admin shopping on the store sees only their own purchases there.
router.get("/", requireAuth, async (req, res, next) => {
  try {
    const { status, customerId, mine } = req.query as Record<string, string>;
    const conditions: any[] = [];
    const authCtx = req.auth!;

    if (authCtx.role === "admin" && mine !== "true") {
      // Admins can see all orders or filter by customerId
      if (customerId) conditions.push(eq(orders.customerId, Number(customerId)));
    } else {
      // Regular customer can ONLY view their own orders
      if (!authCtx.customerId) {
        return res.json([]);
      }
      conditions.push(eq(orders.customerId, authCtx.customerId));
    }

    if (status) conditions.push(eq(orders.orderStatus, status as any));

    const rows = await db
      .select({
        orderId: orders.orderId,
        orderDate: orders.orderDate,
        orderStatus: orders.orderStatus,
        totalAmount: orders.totalAmount,
        shippingAddress: orders.shippingAddress,
        customerId: orders.customerId,
        customerName: user.name,
        customerEmail: user.email,
      })
      .from(orders)
      .leftJoin(customer, eq(orders.customerId, customer.customerId))
      .leftJoin(user, eq(customer.userId, user.id))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(orders.orderDate));
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/orders/buy-again?limit=12
// The signed-in customer's previously ordered (still active) products,
// most recently ordered first. Must stay above GET /:id.
router.get("/buy-again", requireAuth, async (req, res, next) => {
  try {
    const customerId = req.auth!.customerId;
    if (!customerId) return res.json([]);
    const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 50);
    const lastOrderedAt = sql<string>`max(${orders.orderDate})`;
    const rows = await db
      .select({
        productId: orderDetails.productId,
        lastOrderedAt,
        timesOrdered: sql<number>`count(distinct ${orders.orderId})::int`,
      })
      .from(orderDetails)
      .innerJoin(orders, eq(orderDetails.orderId, orders.orderId))
      .innerJoin(product, eq(orderDetails.productId, product.productId))
      .where(
        and(
          eq(orders.customerId, customerId),
          ne(orders.orderStatus, "Cancelled"),
          eq(product.isActive, true)
        )
      )
      .groupBy(orderDetails.productId)
      .orderBy(desc(lastOrderedAt), asc(orderDetails.productId))
      .limit(limit);
    res.json(rows);
  } catch (err) { next(err); }
});

// GET /api/orders/:id  — includes order items
router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const authCtx = req.auth!;

    const [order] = await db
      .select({
        orderId: orders.orderId,
        orderDate: orders.orderDate,
        orderStatus: orders.orderStatus,
        totalAmount: orders.totalAmount,
        shippingAddress: orders.shippingAddress,
        customerId: orders.customerId,
        customerName: user.name,
        customerEmail: user.email,
      })
      .from(orders)
      .leftJoin(customer, eq(orders.customerId, customer.customerId))
      .leftJoin(user, eq(customer.userId, user.id))
      .where(eq(orders.orderId, id));
    if (!order) return next(notFound("Order not found"));

    // Verify ownership: customers can only view their own order
    if (authCtx.role !== "admin" && order.customerId !== authCtx.customerId) {
      return next(forbidden("You do not have access to view this order"));
    }

    const items = await db
      .select({
        orderDetailId: orderDetails.orderDetailId,
        productId: orderDetails.productId,
        quantity: orderDetails.quantity,
        unitPrice: orderDetails.unitPrice,
        productName: product.productName,
        imageUrl: product.imageUrl,
      })
      .from(orderDetails)
      .leftJoin(product, eq(orderDetails.productId, product.productId))
      .where(eq(orderDetails.orderId, id));

    const [pay] = await db.select().from(payment).where(eq(payment.orderId, id));

    res.json({ ...order, items, payment: pay ?? null });
  } catch (err) { next(err); }
});

// PATCH /api/orders/:id/status (Admin only)
router.patch("/:id/status", requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return next(badRequest("Invalid order ID"));
    }

    const { orderStatus } = req.body as { orderStatus?: string };
    if (!orderStatus || !VALID_ORDER_STATUSES.includes(orderStatus as ValidOrderStatus)) {
      return next(badRequest(`Invalid orderStatus. Must be one of: ${VALID_ORDER_STATUSES.join(", ")}`));
    }
    const targetStatus = orderStatus as ValidOrderStatus;

    const updatedOrder = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(eq(orders.orderId, id))
        .limit(1);

      if (!existing) {
        throw notFound("Order not found");
      }

      const currentStatus = existing.orderStatus as ValidOrderStatus;
      if (currentStatus === targetStatus) {
        return existing;
      }

      const allowedNext = ALLOWED_ADMIN_TRANSITIONS[currentStatus] ?? [];
      if (!allowedNext.includes(targetStatus)) {
        throw badRequest(`Cannot change order status from ${currentStatus} to ${targetStatus}`);
      }

      const [updated] = await tx
        .update(orders)
        .set({ orderStatus: targetStatus })
        .where(and(eq(orders.orderId, id), eq(orders.orderStatus, currentStatus)))
        .returning();

      if (!updated) {
        throw badRequest("Order status changed concurrently; please refresh and try again");
      }

      if (targetStatus === "Cancelled") {
        await restoreStockAndUpdatePaymentOnCancel(tx, id);
      }

      return updated;
    });

    res.json(updatedOrder);
  } catch (err) { next(err); }
});

// POST /api/orders/:id/cancel (Customer cancels their own Pending/Confirmed order)
router.post("/:id/cancel", requireCustomer, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return next(badRequest("Invalid order ID"));
    }

    const customerId = req.auth!.customerId!;

    const cancelledOrder = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(eq(orders.orderId, id))
        .limit(1);

      if (!existing) {
        throw notFound("Order not found");
      }

      if (existing.customerId !== customerId) {
        throw forbidden("You can only cancel your own orders");
      }

      const currentStatus = existing.orderStatus as ValidOrderStatus;
      if (!CUSTOMER_CANCELLABLE_STATUSES.has(currentStatus)) {
        throw badRequest(`Orders with status "${currentStatus}" cannot be cancelled`);
      }

      const [updated] = await tx
        .update(orders)
        .set({ orderStatus: "Cancelled" })
        .where(and(eq(orders.orderId, id), eq(orders.orderStatus, currentStatus)))
        .returning();

      if (!updated) {
        throw badRequest("Order status changed concurrently; please refresh and try again");
      }

      await restoreStockAndUpdatePaymentOnCancel(tx, id);

      return updated;
    });

    res.json(cancelledOrder);
  } catch (err) { next(err); }
});

export default router;
