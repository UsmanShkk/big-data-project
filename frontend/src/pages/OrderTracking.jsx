import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useNavigate } from "react-router-dom";

const socket = io("http://localhost:5000");

export default function OrderTracking() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);

  // Status colors for better UX
  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800", 
      accepted: "bg-blue-100 text-blue-800",
      preparing: "bg-orange-100 text-orange-800",
      out_for_delivery: "bg-purple-100 text-purple-800",
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800"
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  // Check notification permission and show prompt
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        setShowNotificationPrompt(true);
      }
    }
  }, []);

  // Request notification permission
  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setShowNotificationPrompt(false);
      
      if (permission === 'granted') {
        showNotification('Great! You\'ll now receive order updates even when this tab is closed.');
      }
    }
  };

  // Enhanced notification function
  const showNotification = (message, options = {}) => {
    // Browser notification (if permission granted)
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('🍕 Order Update', { 
        body: message,
        icon: '/favicon.ico',
        badge: '/badge-icon.png',
        tag: 'order-update',
        requireInteraction: true,
        ...options
      });
    }
    
    // Always show in-app notification as backup
    showInAppNotification(message);
  };

  // In-app toast notification
  const showInAppNotification = (message) => {
    // Remove existing toasts
    const existingToasts = document.querySelectorAll('.order-toast');
    existingToasts.forEach(toast => toast.remove());

    // Create new toast
    const toast = document.createElement('div');
    toast.className = 'order-toast fixed top-4 right-4 bg-blue-500 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm transform transition-all duration-300 translate-x-full';
    toast.innerHTML = `
      <div class="flex items-center space-x-2">
        <span>🔔</span>
        <span class="text-sm">${message}</span>
      </div>
    `;
    
    document.body.appendChild(toast);
    
    // Slide in animation
    setTimeout(() => {
      toast.classList.remove('translate-x-full');
    }, 100);
    
    // Auto remove after 5 seconds with slide out
    setTimeout(() => {
      toast.classList.add('translate-x-full');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 5000);
  };

  // Format estimated delivery time
  const formatDeliveryTime = (timestamp) => {
    if (!timestamp) return "⏳ Waiting for vendor confirmation";
    
    const deliveryTime = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.ceil((deliveryTime - now) / (1000 * 60));
    
    if (diffMinutes <= 0) return "🚚 Should arrive any moment!";
    if (diffMinutes < 60) return `🕐 Estimated in ${diffMinutes} minutes`;
    
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    if (hours === 1) return `🕐 Estimated in 1 hour ${minutes} minutes`;
    
    return `📅 ${deliveryTime.toLocaleString()}`;
  };

  // Play notification sound
  const playNotificationSound = () => {
    try {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhEEOa3/Eie');
      audio.volume = 0.3;
      audio.play().catch(() => {}); // Ignore errors if audio fails
    } catch (error) {
      // Silent fail for audio
    }
  };

  useEffect(() => {
    // Fetch customer orders
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await fetch("http://localhost:5000/api/order_check", {
          credentials: "include"
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Handle different response structures
        const ordersArray = Array.isArray(data) ? data : (data.orders || data.data || []);
        setOrders(ordersArray);
        console.log('Fetched orders:', ordersArray);

        // Join Socket.io rooms for each order
        ordersArray.forEach(order => {
          socket.emit("joinOrderRoom", order._id);
          console.log(`Joined room for order: ${order._id}`);
        });

        setLoading(false);
      } catch (err) {
        console.error("Error fetching orders:", err);
        setOrders([]);
        setLoading(false);
      }
    };

    fetchOrders();

    // Socket connection events
    socket.on("connect", () => {
      setConnectionStatus("Connected");
      console.log("Connected to server");
    });

    socket.on("disconnect", () => {
      setConnectionStatus("Disconnected");
      console.log("Disconnected from server");
    });

    socket.on("connect_error", (error) => {
      setConnectionStatus("Connection Error");
      console.error("Socket connection error:", error);
    });

    // Listen for order updates
    socket.on("orderStatusUpdated", (updatedOrder) => {
      console.log("Order updated received:", updatedOrder);
      
      setOrders(prevOrders => {
        const newOrders = prevOrders.map(order => 
          order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order
        );
        return newOrders;
      });

      // Show notifications for status changes
      const statusMessages = {
        confirmed: '✅ Your order has been confirmed!',
        accepted: '✅ Your order has been accepted!',
        preparing: '👨‍🍳 Your order is being prepared!',
        out_for_delivery: '🚚 Your order is out for delivery!',
        delivered: '🎉 Your order has been delivered!'
      };

      const message = statusMessages[updatedOrder.status] || 
                     `Order status updated to: ${updatedOrder.status.replace(/_/g, ' ')}`;

      showNotification(message);
      playNotificationSound();
    });

    // Cleanup
    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("connect_error");
      socket.off("orderStatusUpdated");
    };
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-lg">Loading your orders...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Notification Permission Prompt */}
      {showNotificationPrompt && (
        <div className="fixed top-0 left-0 w-full bg-blue-500 text-white p-3 z-50 shadow-lg">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <div className="flex items-center space-x-2">
              <span>🔔</span>
              <span>Get notified when your order status changes!</span>
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={requestNotificationPermission}
                className="bg-white text-blue-500 px-4 py-1 rounded text-sm hover:bg-gray-100 transition-colors"
              >
                Enable Notifications
              </button>
              <button 
                onClick={() => setShowNotificationPrompt(false)}
                className="text-blue-200 hover:text-white px-3 py-1 text-sm transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className={`flex justify-between items-center mb-6 ${showNotificationPrompt ? 'mt-16' : ''}`}>
        <h2 className="text-3xl font-bold text-gray-800">My Orders</h2>
      <button onClick={()=>navigate('/customer-panel')}>

        Back to Panel

      </button>

        </div>
        {/* <div className={`px-4 py-2 rounded-full text-sm font-medium flex items-center space-x-2 ${
          connectionStatus === "Connected" 
            ? "bg-green-100 text-green-800" 
            : connectionStatus === "Connecting..."
            ? "bg-yellow-100 text-yellow-800"
            : "bg-red-100 text-red-800"
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            connectionStatus === "Connected" ? "bg-green-500" : 
            connectionStatus === "Connecting..." ? "bg-yellow-500" : "bg-red-500"
          }`}></div>
          <span>{connectionStatus}</span>
        </div>
       </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">🍽️</div>
          <p className="text-gray-500 text-xl mb-2">No orders found</p>
          <p className="text-gray-400">Place your first order to see it here!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map(order => (
            <div key={order._id} className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 hover:shadow-xl transition-shadow">
              {/* Order Header */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="font-bold text-xl text-gray-800">Order #{order._id.slice(-8).toUpperCase()}</h3>
                  <p className="text-gray-600 mt-1">🏪 {order.vendor?.name || "Unknown Vendor"}</p>
                  <p className="text-gray-600">💰 Total: <span className="font-semibold">${order.totalAmount}</span></p>
                  {order.distance && (
                    <p className="text-gray-600">📍 Distance: <span className="font-semibold">{order.distance} km</span></p>
                  )}
                </div>
                <span className={`px-4 py-2 rounded-full text-sm font-bold ${getStatusColor(order.status)}`}>
                  {order.status.replace(/_/g, " ").toUpperCase()}
                </span>
              </div>

              {/* Estimated Delivery Time */}
              <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-l-4 border-blue-400">
                <p className="font-semibold text-lg text-gray-800">
                  {formatDeliveryTime(order.estimatedDeliveryTime)}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span className="font-medium">Pending</span>
                  <span className="font-medium">Confirmed</span>
                  <span className="font-medium">Preparing</span>
                  <span className="font-medium">Out for Delivery</span>
                  <span className="font-medium">Delivered</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className={`h-3 rounded-full transition-all duration-700 ease-in-out ${
                      order.status === 'pending' ? 'w-1/5 bg-gradient-to-r from-yellow-400 to-yellow-500' :
                      order.status === 'confirmed' || order.status === 'accepted' ? 'w-2/5 bg-gradient-to-r from-blue-400 to-blue-500' :
                      order.status === 'preparing' ? 'w-3/5 bg-gradient-to-r from-orange-400 to-orange-500' :
                      order.status === 'out_for_delivery' ? 'w-4/5 bg-gradient-to-r from-purple-400 to-purple-500' :
                      order.status === 'delivered' ? 'w-full bg-gradient-to-r from-green-400 to-green-500' :
                      'w-0 bg-gray-400'
                    }`}
                  ></div>
                </div>
              </div>

              {/* Order Items */}
              <div className="mb-6">
                <h4 className="font-semibold mb-3 text-gray-800">🍕 Items Ordered:</h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  {order.items?.length > 0 ? (
                    <ul className="space-y-2">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between items-center">
                          <span className="text-gray-700">
                            {item.meal?.name || "Unknown Item"} × {item.quantity}
                          </span>
                          <span className="font-semibold text-gray-800">
                            ${(item.price * item.quantity).toFixed(2)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-gray-500">No items found</p>
                  )}
                </div>
              </div>

              {/* Status History */}
              <div className="mb-4">
                <h4 className="font-semibold mb-3 text-gray-800">📋 Order Timeline:</h4>
                <div className="space-y-3">
                  {order.statusHistory?.length > 0 ? (
                    order.statusHistory.slice().reverse().map((status, idx) => (
                      <div key={idx} className="flex items-center space-x-4">
                        <div className={`w-4 h-4 rounded-full flex-shrink-0 ${
                          idx === 0 ? "bg-blue-500 ring-4 ring-blue-200" : "bg-gray-300"
                        }`}></div>
                        <div className="flex-1 flex justify-between items-center">
                          <span className="capitalize font-medium text-gray-700">
                            {status.status.replace(/_/g, " ")}
                          </span>
                          <span className="text-gray-500 text-sm">
                            {new Date(status.updatedAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-sm">No timeline available</p>
                  )}
                </div>
              </div>

              {/* Delivery Address */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-gray-600">
                  📍 <span className="font-semibold">Delivery Address:</span> {order.deliveryAddress}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}