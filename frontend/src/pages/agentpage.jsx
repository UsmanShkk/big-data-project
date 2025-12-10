import { useEffect, useState } from "react";
import { getAvailableOrders, acceptOrder } from "../api"; 
import io from "socket.io-client";

export default function AgentPortal() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);

  // Fetch available orders
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data } = await getAvailableOrders();
      setOrders(data);
    } catch (err) {
      console.error("Error fetching orders:", err);
    } finally {
      setLoading(false);
    }
  };

  // Accept order + notify vendor
  const handleAccept = async (orderId) => {
    try {
      const { data } = await acceptOrder(orderId);
  
      if (socket) {
        socket.emit("agentAcceptedOrder", {
          orderId,
          vendorId: data.order?.vendor?._id,         // ✅ correct path
          agentName: data.order?.deliveryAgent?.name || "Agent" // ✅ correct path
        });
      }
  
      fetchOrders();
    } catch (err) {
      console.error("Error accepting order:", err);
    }
  };
  

  // Setup socket connection once
  useEffect(() => {
    const socketInstance = io("http://localhost:5000", {
      withCredentials: true,
    });
    setSocket(socketInstance);

    socketInstance.on("connect", () => {
      console.log("✅ Agent connected to socket:", socketInstance.id);
    });

    socketInstance.on("disconnect", () => {
      console.log("❌ Agent disconnected from socket");
    });

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="p-6 bg-gray-100 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">Delivery Agent Portal</h1>

      {loading ? (
        <p>Loading orders...</p>
      ) : orders.length === 0 ? (
        <p>No available orders.</p>
      ) : (
        orders.map((order) => (
          <div
            key={order._id}
            className="border rounded-lg p-4 shadow mb-4 bg-white"
          >
            <h3 className="font-bold text-lg">Order #{order._id}</h3>
            <p>
              <strong>Customer:</strong> {order.customer?.name}
            </p>
            <p>
              <strong>Address:</strong> {order.deliveryAddress}
            </p>
            <p>
              <strong>Status:</strong> {order.status}
            </p>

            <div className="mt-3 flex gap-2">
              {order.status === "preparing" && (
                <button
                  onClick={() => handleAccept(order._id)}
                  className="px-3 py-1 bg-green-500 text-white rounded"
                >
                  Accept Order
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
