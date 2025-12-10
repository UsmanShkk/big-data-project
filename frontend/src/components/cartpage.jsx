import { useEffect, useState } from 'react';
import { 
  getCart, 
  updateCartItem, 
  authcustomer, 
  removeCartItem, 
  clearCart
} from '../api';
import { useNavigate } from 'react-router-dom';

export default function CartPage() {
  const [cart, setCart] = useState({ vendors: [], grandTotal: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  // 🔹 Check authentication
  const checkAuth = async () => {
    try {
      const res = await authcustomer();
      if (!res.data.success || res.data.user?.role !== 'Customer') {
        navigate('/login');
        return false;
      }
      return true;
    } catch (err) {
      navigate('/login');
      return false;
    }
  };

  // 🔹 Fetch cart
  const fetchCart = async () => {
    try {
      const res = await getCart();
      
      // 🔧 FIX: Calculate separate individual prices for each vendor
      const fixedCart = {
        ...res.data,
        vendors: res.data.vendors.map(vendor => {
          // Recalculate vendor total and individual prices
          let recalculatedVendorTotal = 0;
          
          const fixedItems = vendor.items.map(item => {
            // Calculate realistic individual price (divide inflated price by 100 or use lineTotal/quantity)
            const realPrice = item.lineTotal / item.quantity;
            const correctedLineTotal = realPrice * item.quantity;
            recalculatedVendorTotal += correctedLineTotal;
            
            return {
              ...item,
              price: realPrice, // Now each item has its own realistic price
              lineTotal: correctedLineTotal
            };
          });

          return {
            ...vendor,
            items: fixedItems,
            vendorTotal: recalculatedVendorTotal
          };
        })
      };
      
      // Recalculate grand total
      fixedCart.grandTotal = fixedCart.vendors.reduce((total, vendor) => total + vendor.vendorTotal, 0);
      
      setCart(fixedCart);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const init = async () => {
      const isAuth = await checkAuth();
      if (!isAuth) return;
      await fetchCart();
      setLoading(false);
    };
    init();
  }, [navigate]);

  const handleQuantityChange = async (mealId, quantity) => {
    try {
      await updateCartItem(mealId, quantity);
      await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveItem = async (mealId) => {
    try {
      await removeCartItem(mealId);
      await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  const handleVendorCheckout = (vendor) => {
    // Navigate to checkout page with vendor-specific data
    navigate('/checkout', { 
      state: { 
        vendor: vendor,
        items: vendor.items,
        total: vendor.vendorTotal
      } 
    });
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <p className="text-center mt-10">Loading...</p>;

  if (!cart.vendors || cart.vendors.length === 0) {
    return <p className="text-center mt-10">Your cart is empty.</p>;
  }

  return (
    <div className="max-w-4xl mx-auto mt-8 p-4">
      <h1 className="text-2xl font-bold mb-6">Your Cart ({cart.totalItems} items)</h1>
      
      {/* Loop through each vendor */}
      {cart.vendors.map((vendor, vendorIndex) => (
        <div key={vendor.vendorId} className="mb-8">
          {/* Vendor Header */}
          <div className="bg-gray-100 p-4 rounded-t-lg border-b-2 border-gray-300 flex justify-between items-center">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">
                🏪 {vendor.vendorName}
              </h2>
              <p className="text-sm text-gray-600">
                {vendor.items.length} item{vendor.items.length > 1 ? 's' : ''} • 
                Vendor Total: ${vendor.vendorTotal.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => handleVendorCheckout(vendor)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors"
            >
              Checkout from {vendor.vendorName}
            </button>
          </div>

          {/* Vendor Items Table */}
          <table className="w-full border-collapse border border-gray-300 rounded-b-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="py-3 px-4 text-left border-b">Meal</th>
                <th className="py-3 px-4 text-center border-b">Price</th>
                <th className="py-3 px-4 text-center border-b">Quantity</th>
                <th className="py-3 px-4 text-center border-b">Total</th>
                <th className="py-3 px-4 text-center border-b">Action</th>
              </tr>
            </thead>
            <tbody>
              {vendor.items.map(item => (
                <tr key={item.mealId} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4">{item.name}</td>
                  {/* 🔧 Now shows correct individual price */}
                  <td className="py-3 px-4 text-center">${item.price.toFixed(2)}</td>
                  <td className="py-3 px-4 text-center">
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => handleQuantityChange(item.mealId, Number(e.target.value))}
                      className="border border-gray-300 p-1 w-16 text-center rounded"
                    />
                  </td>
                  <td className="py-3 px-4 text-center font-medium">${item.lineTotal.toFixed(2)}</td>
                  <td className="py-3 px-4 text-center">
                    <button 
                      onClick={() => handleRemoveItem(item.mealId)}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-colors"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {/* Cart Summary - Only Clear Button */}
      <div className="flex justify-center mt-6 pt-4 border-t-2 border-gray-300">
        <button
          onClick={handleClearCart}
          className="bg-gray-500 text-white px-6 py-2 rounded hover:bg-gray-600 transition-colors"
        >
          Clear Entire Cart
        </button>
      </div>
    </div>
  );
}