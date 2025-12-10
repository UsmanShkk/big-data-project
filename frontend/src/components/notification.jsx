import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { io } from "socket.io-client";

const VendorOrders = ({ vendorId }) => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [orderHistory, setOrderHistory] = useState([]);
  const [newOrders, setNewOrders] = useState([]);
  const [socket, setSocket] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (!vendorId) {
      console.log("⏳ Waiting for vendorId...");
      return;
    }

    console.log("🔌 Connecting to socket with vendorId:", vendorId);

    const socketInstance = io("http://localhost:5000", {
      withCredentials: true,
    });

    setSocket(socketInstance);

    // Join vendor room immediately on connection
    socketInstance.on("connect", () => {
      console.log("✅ Connected to server");
      socketInstance.emit("joinVendorRoom", vendorId);
      console.log(`🏪 Joined vendor room: vendor_${vendorId}`);
    });

    // ✅ Listen for new orders (placed by customer)
    socketInstance.on("newOrder", (order) => {
      console.log("📦 New order received:", order);

      setOrders((prev) => [order, ...prev]);
      setOrderHistory((prev) => [order, ...prev].slice(0, 5));

      const notification = {
        _id: order._id,
        type: "newOrder",
        message: `🆕 New order from ${order.customer?.name || "customer"}`,
        totalAmount: order.totalAmount,
        customerName: order.customer?.name,
        timestamp: new Date().toLocaleTimeString(),
      };

      setNewOrders((prev) => [...prev, notification]);
    });

    // ✅ Listen for agent acceptance
    socketInstance.on("agentAcceptedOrder", ({ orderId, agentName }) => {
      console.log(`🚚 Agent ${agentName} accepted order ${orderId}`);

      const notification = {
        _id: orderId,
        type: "agentAcceptedOrder",
        message: `🚚 ${agentName} accepted order ${orderId}`,
        timestamp: new Date().toLocaleTimeString(),
      };

      setNewOrders((prev) => [...prev, notification]);
    });

    socketInstance.on("roomJoined", (data) => {
      console.log("🎯 Room joined confirmed:", data);
    });

    socketInstance.on("disconnect", () => {
      console.log("❌ Disconnected from server");
    });

    socketInstance.on("connect_error", (error) => {
      console.error("🚨 Connection error:", error);
    });

    return () => {
      console.log("🧹 Cleaning up socket connection");
      socketInstance.disconnect();
    };
  }, [vendorId]);

  const handleNotificationClick = (orderId) => {
    // Remove specific notification
    setNewOrders((prev) => prev.filter((n) => n._id !== orderId));
    navigate("/vendororder"); // Navigate to orders page
  };

  const closeNotification = (orderId, e) => {
    e.stopPropagation(); // Prevent popup click
    setNewOrders((prev) => prev.filter((n) => n._id !== orderId));
  };

  const handleBellClick = () => {
    setShowNotifications(!showNotifications);
  };

  // Don't render anything if no vendorId yet
  if (!vendorId) {
    return (
      <div className="text-sm text-gray-500">Loading notifications...</div>
    );
  }

  return (
    <div className="relative">
      {/* Notification Bell Icon */}
      <div className="relative">
        <div
          className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition cursor-pointer"
          onClick={handleBellClick}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 text-gray-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 17h5l-5 5-5-5h5zm0 0V2"
            />
          </svg>
        </div>

        {/* Notification Badge */}
        {newOrders.length > 0 && (
          <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
            {newOrders.length}
          </div>
        )}
      </div>

      {/* Last 5 Notifications Dropdown */}
      {showNotifications && (
        <div className="absolute top-12 right-0 z-40 w-80 bg-white border rounded-lg shadow-lg max-h-96 overflow-y-auto">
          <div className="p-3 border-b bg-gray-50 rounded-t-lg">
            <h3 className="font-semibold text-gray-800">Recent Orders</h3>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {orderHistory.length > 0 ? (
              orderHistory.map((order, index) => (
                <div
                  key={order._id || index}
                  className="p-3 border-b hover:bg-gray-50 cursor-pointer"
                  onClick={() => navigate("/vendororder")}
                >
                  <p className="text-sm font-medium">Order #{order._id}</p>
                  <p className="text-sm text-gray-600">
                    Total: ${order.totalAmount}
                  </p>
                  <p className="text-xs text-gray-500">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString()
                      : "Just now"}
                  </p>
                </div>
              ))
            ) : (
              <div className="p-4 text-center text-gray-500 text-sm">
                No recent orders
              </div>
            )}
          </div>
        </div>
      )}

      {/* Multiple New Notifications Popups */}
      {newOrders.map((notif, index) => (
        <div
          key={notif._id}
          className="absolute z-50 w-80 bg-white border rounded-lg shadow-lg p-4 cursor-pointer hover:shadow-xl transition-shadow"
          style={{
            top: `${12 + index * 120}px`,
            right: "0px",
            zIndex: 50 + index,
          }}
          onClick={() => handleNotificationClick(notif._id)}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-green-600 mb-2">🔔 Notification</h3>
              <p className="text-sm">{notif.message}</p>

              {notif.type === "newOrder" && (
                <>
                  <p className="text-sm">
                    <strong>Total:</strong> ${notif.totalAmount}
                  </p>
                  <p className="text-sm">
                    <strong>Customer:</strong>{" "}
                    {notif.customerName || "Unknown"}
                  </p>
                </>
              )}

              <p className="text-xs text-blue-500 mt-2 font-medium">
                Click to view all orders
              </p>
              <p className="text-xs text-gray-500">{notif.timestamp}</p>
            </div>
            <button
              onClick={(e) => closeNotification(notif._id, e)}
              className="text-gray-400 hover:text-gray-600 ml-2"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default VendorOrders;
