// src/pages/StripePage.jsx
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";

// Load Stripe publishable key once
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export default function StripePage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Get data from navigate state
  const { orderData, vendor, items, totalAmount } = location.state || {};

  if (!items) {
    return (
      <div className="flex flex-col items-center mt-20">
        <p className="text-red-600">⚠️ No items found for checkout</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 px-4 py-2 bg-gray-600 text-white rounded-lg"
        >
          Go Back
        </button>
      </div>
    );
  }

  const handleCheckout = async () => {
    try {
      // Call backend to create a Checkout Session
      const response = await fetch("http://localhost:5000/api/payment/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ items }),
      });

      const session = await response.json();

      // Redirect to Stripe Checkout
      const stripe = await stripePromise;
      await stripe.redirectToCheckout({
        sessionId: session.id,
      });
    } catch (err) {
      console.error("Checkout error:", err);
    }
  };

  return (
    <div className="flex flex-col items-center mt-10">
      <h1 className="text-2xl font-bold mb-4">Stripe Checkout</h1>
      <p className="mb-6">Total Amount: ${totalAmount}</p>
      <button
        onClick={handleCheckout}
        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        Pay Now
      </button>
    </div>
  );
}
