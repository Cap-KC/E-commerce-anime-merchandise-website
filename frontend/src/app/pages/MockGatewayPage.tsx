import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { CreditCard, CheckCircle, XCircle, ShieldCheck, Loader2 } from "lucide-react";

export function MockGatewayPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSimulatePayment = async (outcome: "SUCCESS" | "DECLINED") => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("http://localhost:5000/api/payments/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentToken: token,
          simulateOutcome: outcome,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Redirect back to your store's success screen
        navigate(`/order-success?txn=${data.transactionId}&orderId=${data.orderId}`);
      } else {
        setError(data.message || "Payment processing failed.");
      }
    } catch (err) {
      setError("Server error during transaction simulation.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C10] flex items-center justify-center p-4">
      <div className="bg-[#1F2833] border border-white/10 text-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
        <div className="flex items-center gap-2 mb-6 text-[#FF6B35]">
          <ShieldCheck className="w-8 h-8" />
          <h1 className="text-2xl font-bold">Dummy Bank Sandbox</h1>
        </div>

        <p className="text-sm text-[#C5C6C7] mb-6">
          Token: <code className="bg-black/40 px-2 py-1 rounded text-xs text-[#FF6B35]">{token || "No Token Provided"}</code>
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <button
            onClick={() => handleSimulatePayment("SUCCESS")}
            disabled={loading || !token}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
            Simulate Successful Payment
          </button>

          <button
            onClick={() => handleSimulatePayment("DECLINED")}
            disabled={loading || !token}
            className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <XCircle className="w-5 h-5" />}
            Simulate Card Decline
          </button>
        </div>
      </div>
    </div>
  );
}