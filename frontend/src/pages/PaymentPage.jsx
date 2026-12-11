import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Loader2, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { cancelOrder, fetchOrder } from "../services/orderService";
import { getPaymentConfig, initiatePayment } from "../services/paymentService";
import { useAuth } from "../context/AuthContext";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";

export default function PaymentPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [paymentConfig, setPaymentConfig] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState("idle"); // idle, processing, success, failure
  const [paymentError, setPaymentError] = useState("");

  useEffect(() => {
    loadOrder();
    loadPaymentConfig();
  }, [orderId]);

  async function loadOrder() {
    try {
      const data = await fetchOrder(orderId);
      setOrder(data.order);

      // If order is already paid or has issues, redirect
      if (data.order.payment_status === "VERIFIED") {
        navigate(`/student/order-confirmation/${orderId}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to load order.");
    } finally {
      setLoading(false);
    }
  }

  async function loadPaymentConfig() {
    try {
      const config = await getPaymentConfig();
      setPaymentConfig(config);
    } catch (err) {
      console.error("Failed to load payment config:", err);
    }
  }

  async function handlePayment() {
    setPaymentStatus("processing");
    setPaymentError("");

    await initiatePayment({
      orderId: parseInt(orderId),
      userEmail: user?.email || "",
      userName: user?.name || "",
      onSuccess: (result) => {
        setPaymentStatus("success");
        setTimeout(() => {
          navigate(`/student/order-confirmation/${orderId}`);
        }, 1500);
      },
      onError: (err) => {
        setPaymentStatus("failure");
        setPaymentError(err.message || "Payment verification failed.");
      },
      onPaymentFailure: (err) => {
        setPaymentStatus("failure");
        setPaymentError(err.message || "Payment was not completed.");
      },
    });
  }

  async function handleCancelOrder() {
    if (!order || !window.confirm("Cancel this unpaid order and release its pickup slot?")) {
      return;
    }

    setError("");
    setCancelling(true);
    try {
      await cancelOrder(order.id);
      navigate("/student/orders", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Order cancellation failed. Please try again.");
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return <LoadingSpinner />;

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <ErrorMessage message={error || "Order not found."} />
        <button onClick={() => navigate("/student/orders")} className="btn-secondary">
          Back to Orders
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/student/orders")}
          className="rounded-xl border border-[#333333] bg-[#222222] p-2.5 text-[#B3B3B3] hover:border-[#FF7900] hover:text-white transition-colors"
          aria-label="Back to orders"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-white">Payment</h1>
          <p className="text-sm text-[#B3B3B3]">Complete your order payment</p>
        </div>
      </div>
      <ErrorMessage message={error} />

      {/* Payment Status Messages */}
      {paymentStatus === "failure" && (
        <div className="rounded-xl border border-[#E53935]/30 bg-[#E53935]/10 p-4">
          <div className="flex items-start gap-3">
            <XCircle size={20} className="shrink-0 text-[#E53935]" />
            <div>
              <p className="font-semibold text-[#E53935]">Payment Failed</p>
              <p className="text-sm text-[#B3B3B3]">{paymentError}</p>
            </div>
          </div>
          <button
            onClick={() => {
              setPaymentStatus("idle");
              setPaymentError("");
            }}
            className="mt-3 w-full rounded-lg border border-[#E53935]/50 bg-[#E53935]/20 py-2 text-sm font-semibold text-[#E53935] hover:bg-[#E53935]/30"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Payment Config Warning */}
      {paymentConfig && !paymentConfig.configured && (
        <div className="rounded-xl border border-[#FF9A3C]/30 bg-[#FF9A3C]/10 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="shrink-0 text-[#FF9A3C]" />
            <div>
              <p className="font-semibold text-[#FF9A3C]">Razorpay Test Credentials Not Configured</p>
              <p className="text-sm text-[#B3B3B3]">
                Payments are disabled until valid Razorpay test credentials are configured. No simulated payments are accepted.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Order Summary */}
      <div className="rounded-2xl border border-[#333333] bg-[#222222] overflow-hidden">
        <div className="flex items-center gap-2.5 border-b border-[#333333] px-5 py-4">
          <CreditCard size={18} className="text-[#FF7900]" />
          <h2 className="font-bold text-white">Order Summary</h2>
        </div>
        <div className="p-5 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-[#B3B3B3]">Order ID</span>
            <span className="font-mono text-white">#{order.id}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#B3B3B3]">Pickup Time</span>
            <span className="text-white">{order.pickup_time}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[#B3B3B3]">Items</span>
            <span className="text-white">{order.items?.length || 0}</span>
          </div>
          <div className="flex items-center justify-between border-t border-[#333333] pt-3 mt-3">
            <span className="font-semibold text-[#B3B3B3]">Total Amount</span>
            <span className="text-xl font-extrabold text-[#FF7900]">₹{order.total_amount.toFixed(0)}</span>
          </div>
        </div>
      </div>

      {/* Payment Status */}
      {order.payment_status === "FAILED" && (
        <div className="rounded-xl border border-[#E53935]/30 bg-[#E53935]/10 p-4 text-center">
          <p className="text-sm text-[#E53935]">Previous payment attempt failed. Please try again.</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3">
        {paymentStatus === "success" ? (
          <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-6 text-center">
            <CheckCircle2 size={40} className="mx-auto text-[#22C55E]" />
            <p className="mt-2 font-bold text-[#22C55E]">Payment Successful!</p>
            <p className="text-sm text-[#B3B3B3]">Redirecting to confirmation...</p>
          </div>
        ) : paymentStatus === "processing" ? (
          <button disabled className="btn-primary w-full py-4 opacity-75 cursor-not-allowed">
            <Loader2 size={18} className="animate-spin mr-2" />
            Processing Payment...
          </button>
        ) : (
          <>
            <button
              onClick={handlePayment}
              disabled={!paymentConfig?.configured}
              className="btn-primary w-full py-4 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CreditCard size={18} className="mr-2" />
              Pay ₹{order.total_amount.toFixed(0)}
            </button>
            <button
              onClick={handleCancelOrder}
              disabled={cancelling || paymentStatus === "processing"}
              className="w-full rounded-xl border border-[#333333] bg-[#222222] py-3 text-sm font-semibold text-[#B3B3B3] hover:border-[#E53935] hover:text-[#E53935] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelling ? "Cancelling Order..." : "Cancel Order"}
            </button>
          </>
        )}
      </div>

      {/* Security Note */}
      <p className="text-center text-xs text-[#858585]">
        🔒 Secure payment powered by Razorpay. Your payment information is encrypted.
      </p>
    </div>
  );
}