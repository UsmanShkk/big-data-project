import React, { useEffect, useState } from "react";
import { getVendorOrders, updateOrderStatus,authVendor } from "../api";
import VendorOrders from "../components/notification";

const VendorOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(null);
  const [vendorId, setVendorId] = useState(null)
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await authVendor(); // This should fetch vendor info with credentials
        const vendor = res?.data?.vendor;
  
        if (!vendor) {
          console.log("No vendor data found. Redirecting to register.");
          navigate("/register-vendor");
          return;
        }
  
        console.log("Vendor authenticated:", vendor);
        setVendorId(vendor.id); 
      } catch (err) {
        console.log("Vendor not authenticated. Redirecting to register.");
        navigate("/register-vendor");
      }
    };  checkAuth();
  
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  

  // Fetch vendor orders
  const fetchOrders = async () => {
    try {
      setLoading(true);
      // Fetch all orders except delivered ones
      const res = await getVendorOrders({ 
        status: "pending,confirmed,preparing,out_for_delivery" 
      });
      setOrders(res.data.orders || []);
    } catch (err) {
      console.error("Error fetching vendor orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Handle status update
  const handleStatusUpdate = async (orderId, status, preparationTime = null) => {
    try {
      setStatusUpdating(orderId);
      await updateOrderStatus(orderId, { status, preparationTime });
      fetchOrders(); // reload orders after update
    } catch (err) {
      console.error("Error updating status:", err);
    } finally {
      setStatusUpdating(null);
    }
  };

  if (loading) return <p>Loading orders...</p>;

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">Vendor Orders (Active)</h1>
      <VendorOrders vendorId={vendorId} />

      {orders.length === 0 ? (
        <p>No active orders right now.</p>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="border p-4 rounded-lg shadow-md bg-white"
            >
              <h2 className="font-semibold">Order #{order._id}</h2>
              <p>
                <b>Customer:</b> {order.customer?.name}
              </p>
              <p>
                <b>Address:</b> {order.deliveryAddress}
              </p>
              <p>
                <b>Total:</b> ${order.totalAmount}
              </p>
              <p>
                <b>Status:</b> {order.status}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="px-3 py-1 rounded bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50"
                  disabled={statusUpdating === order._id}
                  onClick={() => handleStatusUpdate(order._id, "confirmed")}
                >
                  Confirm
                </button>
                <button
                  className="px-3 py-1 rounded bg-yellow-500 text-white hover:bg-yellow-600 disabled:opacity-50"
                  disabled={statusUpdating === order._id}
                  onClick={() => handleStatusUpdate(order._id, "preparing")}
                >
                  Preparing
                </button>
                <button
                  className="px-3 py-1 rounded bg-purple-500 text-white hover:bg-purple-600 disabled:opacity-50"
                  disabled={statusUpdating === order._id}
                  onClick={() => handleStatusUpdate(order._id, "out_for_delivery")}
                >
                  Out for Delivery
                </button>
                <button
                  className="px-3 py-1 rounded bg-green-500 text-white hover:bg-green-600 disabled:opacity-50"
                  disabled={statusUpdating === order._id}
                  onClick={() => handleStatusUpdate(order._id, "delivered")}
                >
                  Delivered
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VendorOrdersPage;