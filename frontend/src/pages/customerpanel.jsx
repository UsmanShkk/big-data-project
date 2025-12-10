"use client"

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { io } from "socket.io-client"
import { authcustomer, getProfile, logout } from "./../api"

// Initialize socket connection
const socket = io("http://localhost:5000")

export default function CustomerPanel() {
  const navigate = useNavigate()
  const [isAuthChecked, setIsAuthChecked] = useState(false)
  const [showChatDialog, setShowChatDialog] = useState(true)
  const [profile, setProfile] = useState(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState("Connecting...")
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false)
  const [orders, setOrders] = useState([])

  // Check notification permission and show prompt
  useEffect(() => {
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        setShowNotificationPrompt(true)
      }
    }
  }, [])

  // Request notification permission
  const requestNotificationPermission = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission()
      setShowNotificationPrompt(false)

      if (permission === "granted") {
        showNotification("Great! You'll now receive order updates even when this tab is closed.")
      }
    }
  }

  // Enhanced notification function
  const showNotification = (message, options = {}) => {
    // Browser notification (if permission granted)
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("🍕 Order Update", {
        body: message,
        icon: "/favicon.ico",
        badge: "/badge-icon.png",
        tag: "order-update",
        requireInteraction: true,
        ...options,
      })
    }

    // Always show in-app notification as backup
    showInAppNotification(message)
  }

  // In-app toast notification
  const showInAppNotification = (message) => {
    // Remove existing toasts
    const existingToasts = document.querySelectorAll(".order-toast")
    existingToasts.forEach((toast) => toast.remove())

    // Create new toast
    const toast = document.createElement("div")
    toast.className =
      "order-toast fixed top-4 right-4 bg-blue-500 text-white p-4 rounded-lg shadow-lg z-50 max-w-sm transform transition-all duration-300 translate-x-full"
    toast.innerHTML = `
      <div class="flex items-center space-x-2">
        <span>🔔</span>
        <span class="text-sm">${message}</span>
      </div>
    `

    document.body.appendChild(toast)

    // Slide in animation
    setTimeout(() => {
      toast.classList.remove("translate-x-full")
    }, 100)

    // Auto remove after 5 seconds with slide out
    setTimeout(() => {
      toast.classList.add("translate-x-full")
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast)
        }
      }, 300)
    }, 5000)
  }

  // Play notification sound
  const playNotificationSound = () => {
    try {
      const audio = new Audio(
        "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhEEOa3/Eie",
      )
      audio.volume = 0.3
      audio.play().catch(() => {}) // Ignore errors if audio fails
    } catch (error) {
      // Silent fail for audio
    }
  }

  // Fetch customer orders and set up socket listeners
  const setupOrderTracking = async (customerId) => {
    try {
      const response = await fetch("http://localhost:5000/api/order_check", {
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        const ordersArray = Array.isArray(data) ? data : data.orders || data.data || []
        setOrders(ordersArray)

        // Join Socket.io rooms for each order
        ordersArray.forEach((order) => {
          socket.emit("joinOrderRoom", order._id)
          console.log(`Joined room for order: ${order._id}`)
        })
      }
    } catch (err) {
      console.error("Error fetching orders for notifications:", err)
    }
  }

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await authcustomer()
        if (!res.data.success || res.data.user?.role !== "Customer") {
          navigate("/login")
        } else {
          setIsAuthChecked(true)
          const profileRes = await getProfile()
          setProfile(profileRes.data)

          // Set up order tracking for notifications
          await setupOrderTracking(profileRes.data._id)
        }
      } catch (err) {
        navigate("/login")
      }
    }

    checkAuth()
  }, [navigate])

  // Socket connection and order update listeners
  useEffect(() => {
    // Socket connection events
    socket.on("connect", () => {
      setConnectionStatus("Connected")
      console.log("Connected to server")
    })

    socket.on("disconnect", () => {
      setConnectionStatus("Disconnected")
      console.log("Disconnected from server")
    })

    socket.on("connect_error", (error) => {
      setConnectionStatus("Connection Error")
      console.error("Socket connection error:", error)
    })

    // Listen for order updates
    socket.on("orderStatusUpdated", (updatedOrder) => {
      console.log("Order update received:", updatedOrder)

      // Update orders state
      setOrders((prevOrders) => {
        const newOrders = prevOrders.map((order) =>
          order._id === updatedOrder._id ? { ...order, ...updatedOrder } : order,
        )
        return newOrders
      })

      // Show notifications for status changes
      const statusMessages = {
        confirmed: "✅ Your order has been confirmed!",
        accepted: "✅ Your order has been accepted!",
        preparing: "👨‍🍳 Your order is being prepared!",
        out_for_delivery: "🚚 Your order is out for delivery!",
        delivered: "🎉 Your order has been delivered!",
      }

      const message =
        statusMessages[updatedOrder.status] || `Order status updated to: ${updatedOrder.status.replace(/_/g, " ")}`

      showNotification(message)
      playNotificationSound()
    })

    // Cleanup
    return () => {
      socket.off("connect")
      socket.off("disconnect")
      socket.off("connect_error")
      socket.off("orderStatusUpdated")
    }
  }, [])

  const handleLogout = async () => {
    try {
      // Disconnect socket before logout
      socket.disconnect()
      await logout() // Sends request with cookies
      navigate("/login")
    } catch (err) {
      console.error("Logout failed:", err)
    }
  }

  if (!isAuthChecked) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-lg font-medium text-gray-600">Checking authentication...</p>
      </div>
    )
  }

  const getInitial = (name) => {
    return name ? name.charAt(0).toUpperCase() : "?"
  }

  return (
    <div
      className="relative min-h-screen"
      style={{
        backgroundImage:
          "url(https://images.unsplash.com/photo-1504674900247-0877df9cc836?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="absolute inset-0 bg-black bg-opacity-40"></div>

      <div className="relative z-10">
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

        <div className={`bg-white bg-opacity-95 backdrop-blur-sm shadow-lg ${showNotificationPrompt ? "mt-16" : ""}`}>
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex justify-between items-center">
              {/* Left side - Welcome message */}
              <div>
                <h1 className="text-3xl font-bold text-gray-800">Welcome Back!</h1>
                <p className="text-gray-600 mt-1">Manage your orders and discover delicious meals</p>
              </div>

              {/* Right side - Profile */}
              {profile && (
                <div className="relative">
                  <div
                    className="flex items-center cursor-pointer space-x-3 bg-white rounded-full px-4 py-2 shadow-md hover:shadow-lg transition-shadow"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                  >
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-green-400 to-green-600 text-white flex items-center justify-center text-lg font-bold shadow-md">
                      {getInitial(profile.name)}
                    </div>
                    <div className="hidden sm:block">
                      <p className="font-semibold text-gray-800">{profile.name}</p>
                      <p className="text-sm text-gray-500">{profile.email}</p>
                    </div>
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-xl z-50">
                      <button
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center space-x-2 transition-colors"
                        onClick={() => navigate("/update-profile")}
                      >
                        <span>👤</span>
                        <span>Edit Profile</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <button
              onClick={() => navigate("/")}
              className="bg-white bg-opacity-80 hover:bg-opacity-90 backdrop-blur-sm text-gray-800 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1"
            >
              <div className="text-lg">🏠</div>
              <div className="text-xs font-medium">Home</div>
            </button>

            <button
              onClick={() => navigate("/orderchecking")}
              className="bg-white bg-opacity-80 hover:bg-opacity-90 backdrop-blur-sm text-gray-800 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1 relative"
            >
              <div className="text-lg">📦</div>
              <div className="text-xs font-medium">Track Order</div>
              {orders.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-blue-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center">
                  {orders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => navigate("/cart")}
              className="bg-white bg-opacity-80 hover:bg-opacity-90 backdrop-blur-sm text-gray-800 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1"
            >
              <div className="text-lg">🛒</div>
              <div className="text-xs font-medium">View Cart</div>
            </button>

            <button
              onClick={() => navigate("/chatbot")}
              className="bg-white bg-opacity-80 hover:bg-opacity-90 backdrop-blur-sm text-gray-800 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1"
            >
              <div className="text-lg">💬</div>
              <div className="text-xs font-medium">AI Chef</div>
            </button>

            <button
              onClick={() => navigate("/mealsplan")}
              className="bg-white bg-opacity-80 hover:bg-opacity-90 backdrop-blur-sm text-gray-800 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1"
            >
              <div className="text-lg">🤖</div>
              <div className="text-xs font-medium">Weekly Plan</div>
            </button>

            <button
              onClick={() => navigate("/preferences")}
              className="bg-white bg-opacity-80 hover:bg-opacity-90 backdrop-blur-sm text-gray-800 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1"
            >
              <div className="text-lg">⚙️</div>
              <div className="text-xs font-medium">Preferences</div>
            </button>

            <button
              onClick={handleLogout}
              className="bg-white bg-opacity-80 hover:bg-red-50 hover:bg-opacity-90 backdrop-blur-sm text-red-600 p-3 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 flex flex-col items-center space-y-1"
            >
              <div className="text-lg">🚪</div>
              <div className="text-xs font-medium">Logout</div>
            </button>
          </div>

          {orders.length > 0 && (
            <div className="bg-white bg-opacity-95 backdrop-blur-sm border border-blue-200 rounded-xl p-6 shadow-lg">
              <h3 className="font-bold text-xl text-blue-800 mb-4 flex items-center">
                <span className="mr-2">📋</span>
                Active Orders Summary
              </h3>
              <div className="grid gap-3">
                {orders.slice(0, 3).map((order) => (
                  <div key={order._id} className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="font-medium text-gray-800">Order #{order._id.slice(-6).toUpperCase()}</span>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        order.status === "delivered"
                          ? "bg-green-100 text-green-800"
                          : order.status === "out_for_delivery"
                            ? "bg-purple-100 text-purple-800"
                            : order.status === "preparing"
                              ? "bg-orange-100 text-orange-800"
                              : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {order.status.replace(/_/g, " ").toUpperCase()}
                    </span>
                  </div>
                ))}
                {orders.length > 3 && (
                  <p className="text-gray-600 text-sm text-center mt-2">+{orders.length - 3} more orders</p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat Dialog Popup - Bottom Right with Slide Animation (unchanged) */}
      {showChatDialog && (
        <div className="fixed bottom-20 right-6 z-50 animate-slide-in-right">
          <div className="bg-white rounded-lg shadow-2xl max-w-xs w-64 border border-gray-200">
            <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-2 rounded-t-lg">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-1">
                  <span className="text-sm">🤖</span>
                  <h3 className="text-xs font-bold">AI Chef</h3>
                </div>
                <button
                  onClick={() => setShowChatDialog(false)}
                  className="text-white hover:text-gray-200 text-sm w-5 h-5 flex items-center justify-center"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-3">
              <p className="text-gray-700 text-xs mb-2">🍽️ Get meal recommendations!</p>
              <div className="bg-gray-50 p-2 rounded mb-2">
                <p className="text-xs text-gray-600 font-medium mb-1">✨ I help with:</p>
                <ul className="text-xs text-gray-500 space-y-0.5">
                  <li>• Meal planning</li>
                  <li>• Nutrition tips</li>
                  <li>• Recipes</li>
                </ul>
              </div>
              <div className="flex space-x-1">
                <button
                  onClick={() => {
                    setShowChatDialog(false)
                    navigate("/chatbot")
                  }}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-2 py-1.5 rounded text-xs font-medium hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                >
                  💬 Chat
                </button>
                <button
                  onClick={() => setShowChatDialog(false)}
                  className="px-2 py-1.5 border border-gray-300 text-gray-600 rounded hover:bg-gray-50 transition-colors text-xs"
                >
                  ×
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  )
}
