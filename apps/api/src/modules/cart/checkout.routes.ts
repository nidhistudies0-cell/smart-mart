import { Router } from "express";
import {
  db,
  orders,
  orderDetails,
  payment,
  product,
  inventory,
  cart,
  eq,
  and,
  gte,
  sql,
} from "@smartmart/db";
import { requireCustomer } from "../../middleware/auth.js";
import { badRequest } from "../../utils/httpError.js";

const router = Router();

const DELIVERY_FEE = 40;
const FREE_DELIVERY_THRESHOLD = 1000;

/**
 * POST /api/checkout
 *
 * Places an order for the authenticated customer. Prices, stock and totals
 * are taken from the database; the client only sends product IDs and quantities.
 * Body: {
 *   items: { productId: number; quantity: number }[];
 *   shippingAddress: string;
 *   paymentMethod: "upi" | "card" | "netbanking" | "cod" | "Cash" | "Card" | "UPI" | "NetBanking" | "Wallet";
 * }
 */
router.post("/", requireCustomer, async (req, res, next) => {
  try {
    const customerId = req.auth!.customerId!;

    const {
      items,
      shippingAddress,
      paymentMethod,
    } = req.body as {
      items: { productId: number; quantity: number }[];
      shippingAddress: string;
      paymentMethod: string;
    };

    // Basic validation
    if (!items || !Array.isArray(items) || items.length === 0) {
      return next(badRequest("Order must contain at least one item"));
    }
    if (!shippingAddress) {
      return next(badRequest("Shipping address is required"));
    }
    if (!paymentMethod) {
      return next(badRequest("Payment method is required"));
    }

    // Map frontend payment method strings to DB enum values
    const paymentMethodMap: Record<string, string> = {
      upi: "UPI",
      card: "Card",
      netbanking: "NetBanking",
      cod: "Cash",
      Cash: "Cash",
      Card: "Card",
      UPI: "UPI",
      NetBanking: "NetBanking",
      Wallet: "Wallet",
    };
    const dbPaymentMethod = paymentMethodMap[paymentMethod];
    if (!dbPaymentMethod) {
      return next(badRequest(`Unsupported payment method: ${paymentMethod}`));
    }

    // Validate products against the DB and compute the total from DB prices
    let subtotal = 0;
    const validatedItems: {
      productId: number;
      quantity: number;
      unitPrice: number;
    }[] = [];

    for (const item of items) {
      const productId = Number(item.productId);
      const qty = Math.round(Number(item.quantity));
      if (!Number.isInteger(productId) || productId <= 0) {
        return next(badRequest("Each item needs a valid productId"));
      }
      if (!Number.isInteger(qty) || qty < 1) {
        return next(badRequest(`Invalid quantity for product ${productId}`));
      }

      const [prod] = await db
        .select({
          productId: product.productId,
          productName: product.productName,
          price: product.price,
          isActive: product.isActive,
          currentStock: inventory.currentStock,
        })
        .from(product)
        .leftJoin(inventory, eq(product.productId, inventory.productId))
        .where(eq(product.productId, productId))
        .limit(1);

      if (!prod || !prod.isActive) {
        return next(badRequest(`Product ${productId} is not available`));
      }
      if ((prod.currentStock ?? 0) < qty) {
        return next(
          badRequest(`Only ${prod.currentStock ?? 0} of "${prod.productName}" left in stock`)
        );
      }

      const unitPrice = Number(prod.price);
      subtotal += unitPrice * qty;
      validatedItems.push({ productId, quantity: qty, unitPrice });
    }

    const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const totalAmount = subtotal + deliveryFee;

    // Run everything in a transaction
    const result = await db.transaction(async (tx) => {
      // 1. Insert the order
      const [newOrder] = await tx
        .insert(orders)
        .values({
          customerId,
          orderStatus: "Pending",
          totalAmount: totalAmount.toFixed(2),
          shippingAddress,
        })
        .returning();

      // 2. Insert order details
      await tx.insert(orderDetails).values(
        validatedItems.map((it) => ({
          orderId: newOrder.orderId,
          productId: it.productId,
          quantity: it.quantity,
          unitPrice: it.unitPrice.toFixed(2),
        }))
      );

      // 3. Insert payment record
      const isCod = dbPaymentMethod === "Cash";
      await tx.insert(payment).values({
        orderId: newOrder.orderId,
        paymentMethod: dbPaymentMethod as any,
        paymentStatus: isCod ? "Pending" : "Completed",
        amount: totalAmount.toFixed(2),
      });

      // 4. Decrement inventory stock
      for (const it of validatedItems) {
        const updated = await tx
          .update(inventory)
          .set({
            currentStock: sql`${inventory.currentStock} - ${it.quantity}`,
            lastUpdated: new Date(),
          })
          .where(and(eq(inventory.productId, it.productId), gte(inventory.currentStock, it.quantity)))
          .returning({ productId: inventory.productId });
        if (updated.length === 0) {
          throw badRequest(`Product ${it.productId} went out of stock while placing the order`);
        }
      }

      // 5. Clear cart items in DB
      await tx.delete(cart).where(eq(cart.customerId, customerId));

      return newOrder;
    });

    res.status(201).json({
      orderId: result.orderId,
      orderStatus: result.orderStatus,
      totalAmount: result.totalAmount,
      subtotal: subtotal.toFixed(2),
      deliveryFee: deliveryFee.toFixed(2),
      message: "Order placed successfully",
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/checkout/my-orders
 * Returns all orders for the currently authenticated customer.
 */
router.get("/my-orders", requireCustomer, async (req, res, next) => {
  try {
    const customerId = req.auth!.customerId!;
    const rows = await db
      .select({
        orderId: orders.orderId,
        orderDate: orders.orderDate,
        orderStatus: orders.orderStatus,
        totalAmount: orders.totalAmount,
        shippingAddress: orders.shippingAddress,
      })
      .from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(sql`${orders.orderDate} DESC`);

    // Fetch items for each order
    const enriched = await Promise.all(
      rows.map(async (order) => {
        const items = await db
          .select({
            orderDetailId: orderDetails.orderDetailId,
            productId: orderDetails.productId,
            quantity: orderDetails.quantity,
            unitPrice: orderDetails.unitPrice,
            productName: product.productName,
          })
          .from(orderDetails)
          .leftJoin(product, eq(orderDetails.productId, product.productId))
          .where(eq(orderDetails.orderId, order.orderId));
        return { ...order, items };
      })
    );

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

export default router;
