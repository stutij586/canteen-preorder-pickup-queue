import api from "./api";

/**
 * Payment service for Razorpay integration.
 * Supports both test mode and production mode.
 */

/**
 * Get payment configuration (Razorpay key ID).
 * @returns {Promise<Object>} Payment config including key and configured status
 */
export async function getPaymentConfig() {
  const { data } = await api.get("/payment/config");
  return data;
}

/**
 * Create a payment order on the backend.
 * @param {number} orderId - The order ID to create payment for
 * @returns {Promise<Object>} Razorpay order details
 */
export async function createPaymentOrder(orderId) {
  const { data } = await api.post(`/orders/${orderId}/payment`);
  return data;
}

/**
 * Verify a payment with the backend.
 * @param {number} orderId - The order ID
 * @param {string} razorpayPaymentId - Razorpay payment ID
 * @param {string} razorpaySignature - Razorpay signature
 * @returns {Promise<Object>} Verification result
 */
export async function verifyPayment(orderId, razorpayPaymentId, razorpaySignature) {
  const { data } = await api.post(`/orders/${orderId}/payment/verify`, {
    razorpay_payment_id: razorpayPaymentId,
    razorpay_signature: razorpaySignature,
  });
  return data;
}

/**
 * Mark payment as failed (called from frontend on payment failure).
 * @param {number} orderId - The order ID
 * @returns {Promise<Object>} Updated order
 */
export async function markPaymentFailed(orderId, razorpayPaymentId) {
  const { data } = await api.post(`/orders/${orderId}/payment/fail`, {
    razorpay_payment_id: razorpayPaymentId,
  });
  return data;
}

/**
 * Get payment status for an order.
 * @param {number} orderId - The order ID
 * @returns {Promise<Object>} Payment status
 */
export async function getPaymentStatus(orderId) {
  const { data } = await api.get(`/orders/${orderId}/payment/status`);
  return data;
}

/**
 * Load Razorpay checkout script dynamically.
 * @returns {Promise<void>}
 */
export async function loadRazorpayScript() {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (window.Razorpay) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
    document.body.appendChild(script);
  });
}

/**
 * Initialize and open Razorpay checkout.
 * @param {Object} options - Checkout options
 * @param {string} options.key - Razorpay key ID
 * @param {string} options.orderId - Razorpay order ID
 * @param {string} options.name - Merchant name
 * @param {string} options.description - Payment description
 * @param {number} options.amount - Amount in paise
 * @param {string} options.prefill.email - Customer email
 * @param {string} options.prefill.name - Customer name
 * @param {Function} options.handler - Success handler
 * @param {Function} options.onFailure - Failure handler
 * @returns {Object} Razorpay instance
 */
export function openRazorpayCheckout({
  key,
  orderId,
  name = "Canteen Pre-Order",
  description = "Food Order Payment",
  amount,
  prefill = {},
  handler,
  onFailure,
}) {
  if (!window.Razorpay) {
    throw new Error("Razorpay SDK not loaded. Call loadRazorpayScript() first.");
  }

  const razorpay = new window.Razorpay({
    key,
    name,
    description,
    order_id: orderId,
    amount, // Amount in paise
    currency: "INR",
    prefill: {
      email: prefill.email || "",
      name: prefill.name || "",
      contact: prefill.contact || "",
    },
    notes: {
      order_id: String(orderId),
    },
    handler: (response) => {
      // Payment successful
      handler({
        paymentId: response.razorpay_payment_id,
        orderId: response.razorpay_order_id,
        signature: response.razorpay_signature,
      });
    },
    modal: {
      ondismiss: () => {
        // User closed the payment modal
        onFailure?.(new Error("Payment modal closed by user"));
      },
    },
    retry: {
      enabled: false,
    },
  });

  razorpay.on("payment.failed", (response) => {
    onFailure?.(new Error(response.error.description || "Payment failed"), {
      paymentId: response.error.metadata?.payment_id,
      code: response.error.code,
      reason: response.error.reason,
      metadata: response.error.metadata,
    });
  });

  razorpay.open();

  return razorpay;
}

/**
 * Complete payment flow - create order, load SDK, and show checkout.
 * @param {Object} params - Payment parameters
 * @param {number} params.orderId - Order ID
 * @param {string} params.userEmail - User email
 * @param {string} params.userName - User name
 * @param {Function} params.onSuccess - Success callback
 * @param {Function} params.onError - Error callback
 * @param {Function} params.onPaymentFailure - Payment failure callback
 * @returns {Promise<void>}
 */
export async function initiatePayment({
  orderId,
  userEmail,
  userName,
  onSuccess,
  onError,
  onPaymentFailure,
}) {
  try {
    // Step 1: Get payment config
    const config = await getPaymentConfig();

    if (!config.configured) {
      // Payment not configured - show info message
      onPaymentFailure?.(new Error("Payment gateway not configured. Please contact support or try again later."));
      return;
    }

    // Step 2: Create payment order on backend
    const paymentOrder = await createPaymentOrder(orderId);

    // Step 3: Load Razorpay SDK
    await loadRazorpayScript();

    // Step 4: Show checkout
    openRazorpayCheckout({
      key: config.razorpay_key_id,
      orderId: paymentOrder.id,
      amount: paymentOrder.amount,
      name: "CODE NEXUS Canteen",
      description: `Order #${orderId}`,
      prefill: {
        email: userEmail,
        name: userName,
      },
      handler: async (response) => {
        try {
          // Step 5: Verify payment on backend
          const result = await verifyPayment(
            orderId,
            response.paymentId,
            response.signature
          );
          onSuccess?.(result);
        } catch (error) {
          onError?.(error);
        }
      },
      onFailure: async (error, details) => {
          if (details?.paymentId) {
            try {
              await markPaymentFailed(orderId, details.paymentId);
            } catch (failureError) {
              onError?.(failureError);
              return;
            }
        }
        onPaymentFailure?.(error, details);
      },
    });
  } catch (error) {
    onError?.(error);
  }
}