import { Router } from "express";
import crypto from "crypto";

const router = Router();

// In-memory store for pending payments (Use Redis or DB in production-like environments)
const pendingSessions = new Map();

/**
 * STEP 1: Create a Payment Session
 * Frontend calls this when the user clicks "Proceed to Payment"
 */
router.post("/create-session", (req, res) => {
  const { amount, orderId, returnUrl } = req.body;

  if (!amount || !orderId) {
    return res.status(400).json({ error: "Missing amount or orderId" });
  }

  // Generate a unique session token
  const paymentToken = "PAY_TOKEN_" + crypto.randomBytes(12).toString("hex");

  // Save session details
  pendingSessions.set(paymentToken, {
    orderId,
    amount,
    returnUrl: returnUrl || "http://localhost:5173/order-success",
    status: "PENDING",
    createdAt: Date.now(),
  });

  return res.json({
    success: true,
    paymentToken,
    // Redirect URL to our dummy gateway UI
    gatewayUrl: `http://localhost:5173/mock-gateway?token=${paymentToken}`,
  });
});

/**
 * STEP 2: Process the Payment
 * Called by our hosted Mock Gateway UI when the user clicks "Pay" or "Fail"
 */
router.post("/process", async (req, res) => {
  const { paymentToken, simulateOutcome } = req.body; // outcome: 'SUCCESS' or 'DECLINED'

  const session = pendingSessions.get(paymentToken);
  if (!session) {
    return res.status(404).json({ error: "Payment session expired or invalid" });
  }

  // Simulate network latency (1 second delay)
  await new Promise((resolve) => setTimeout(resolve, 1000));

  if (simulateOutcome === "DECLINED") {
    session.status = "FAILED";
    return res.status(400).json({
      success: false,
      message: "Card declined by issuing bank (Simulated Failure)",
    });
  }

  // Generate a mock transaction ID
  const transactionId = "TXN_" + crypto.randomBytes(8).toString("hex").toUpperCase();
  session.status = "COMPLETED";
  session.transactionId = transactionId;

  // Clean up session token
  pendingSessions.delete(paymentToken);

  return res.json({
    success: true,
    message: "Payment authorized successfully",
    transactionId,
    orderId: session.orderId,
    amount: session.amount,
  });
});

export default router;