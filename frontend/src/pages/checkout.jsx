// src/pages/CheckoutPage.jsx
import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createOrder, authcustomer } from "../api"; // Add authcustomer import


const CheckoutPage = () => { // Remove user prop since we'll fetch it
  const location = useLocation();
  const navigate = useNavigate();
  const { vendor, items } = location.state || {};
  
  // Add user state
  const [user, setUser] = useState(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod"); // "cod" or "online"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Add useEffect to fetch user
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await authcustomer();
        if (res.data.success && res.data.user?.role === 'Customer') {
          setUser(res.data.user);
        } else {
          navigate('/login');
        }
      } catch (err) {
        console.error('Auth error:', err);
        navigate('/login');
      }
    };
    fetchUser();
  }, [navigate]);

  // Add loading check for user
  if (!user) {
    return <p className="text-center mt-10">Loading...</p>;
  }

  if (!items || !vendor) {
    return <p className="text-center mt-10">No items selected. Go back to cart.</p>;
  }

  // Calculate total amount
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handlePlaceOrder = async () => {
    if (!deliveryAddress) {
      setError("Please enter a delivery address.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // Prepare data for backend 
      const orderData = {
        vendorId: vendor.vendorId || vendor._id,  // ✅ Keep as vendorId - backend expects this
        items: items.map((item) => ({
          meal: item.mealId || item._id,        
          quantity: item.quantity,
          price: item.price,
        })),
        deliveryAddress,
        paymentMethod,
        // Backend gets customer from JWT and calculates totalAmount
      };

      console.log("User object:", user); // Debug user
      console.log("User ID:", user.id); // Debug user ID specifically
      console.log("Order data being sent:", orderData); // Debug log

      // If online payment is selected, redirect to payment page first
      if (paymentMethod === "online") {
        setLoading(false);
        // Navigate to payment page with order data
        navigate("/stripe", { 
          state: { 
            orderData,
            vendor,
            items,
            totalAmount 
          } 
        });
        return;
      }

      // For COD, create order directly
      const order = await createOrder(orderData);
      setLoading(false);

      // Redirect to order tracking page
      navigate(`/orderchecking`);
    } catch (err) {
      console.error("Order creation error:", err);
      console.error("Error response:", err.response?.data);
      console.error("Error status:", err.response?.status);
      setLoading(false);
      setError("Failed to place order. Try again.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-xl shadow-md mt-6">
      <h2 className="text-2xl font-bold mb-4">Checkout</h2>
      
      {/* Cart items */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3">Order Summary</h3>
        {items.map((item) => (
          <div key={item.mealId || item._id} className="flex justify-between py-2 border-b">
            <span>
              {item.name} × {item.quantity}
            </span>
            <span>${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div className="flex justify-between font-bold mt-3 pt-2 border-t">
          <span>Total:</span>
          <span>${totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {/* Delivery Address */}
      <div className="mb-6">
        <label className="block font-medium mb-1">Delivery Address</label>
        <textarea
          className="w-full border p-2 rounded focus:outline-none focus:ring-2 focus:ring-green-500"
          value={deliveryAddress}
          onChange={(e) => setDeliveryAddress(e.target.value)}
          placeholder="Enter your delivery address"
          rows="3"
        />
      </div>

      {/* Payment Method Selection */}
      <div className="mb-6">
        <label className="block font-medium mb-3">Payment Method</label>
        <div className="space-y-3">
          {/* Cash on Delivery Option */}
          <div className="flex items-center">
            <input
              type="radio"
              id="cod"
              name="paymentMethod"
              value="cod"
              checked={paymentMethod === "cod"}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mr-3 h-4 w-4 text-green-600 focus:ring-green-500"
            />
            <label htmlFor="cod" className="flex items-center cursor-pointer">
              <div className="flex items-center">
                <span className="text-2xl mr-2">💵</span>
                <div>
                  <div className="font-medium">Cash on Delivery</div>
                  <div className="text-sm text-gray-600">Pay when your order arrives</div>
                </div>
              </div>
            </label>
          </div>

          {/* Online Payment Option */}
          <div className="flex items-center">
            <input
              type="radio"
              id="online"
              name="paymentMethod"
              value="online"
              checked={paymentMethod === "online"}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mr-3 h-4 w-4 text-green-600 focus:ring-green-500"
            />
            <label htmlFor="online" className="flex items-center cursor-pointer">
              <div className="flex items-center">
                <span className="text-2xl mr-2">💳</span>
                <div>
                  <div className="font-medium">Online Payment</div>
                  <div className="text-sm text-gray-600">Pay now with card/digital wallet</div>
                </div>
              </div>
            </label>
          </div>
        </div>
      </div>

      {/* Payment Method Info */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        {paymentMethod === "cod" ? (
          <div className="flex items-center text-sm text-gray-700">
            <span className="text-lg mr-2">ℹ️</span>
            <span>You will pay ${totalAmount.toFixed(2)} in cash when your order is delivered.</span>
          </div>
        ) : (
          <div className="flex items-center text-sm text-gray-700">
            <span className="text-lg mr-2">🔒</span>
            <span>You will be redirected to secure payment page to complete your transaction.</span>
          </div>
        )}
      </div>

      {/* Error */}
      {error && <p className="text-red-500 mb-3">{error}</p>}

      {/* Place Order Button */}
      <button
        onClick={handlePlaceOrder}
        disabled={loading}
        className={`w-full p-3 rounded-lg transition font-medium ${
          paymentMethod === "cod" 
            ? "bg-green-600 text-white hover:bg-green-700" 
            : "bg-blue-600 text-white hover:bg-blue-700"
        }`}
      >
        {loading ? (
          "Processing..."
        ) : paymentMethod === "cod" ? (
          "Place Order (COD)"
        ) : (
          "Proceed to Payment"
        )}
      </button>
    </div>
  );
};

export default CheckoutPage;