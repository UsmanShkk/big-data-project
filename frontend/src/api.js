import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api", 
  withCredentials: true,
  timeout: 200000,
});

API.interceptors.request.use(
  (config) => {
    console.log('Making request to:', config.baseURL + config.url);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

API.interceptors.response.use(
  (response) => {
    console.log('Response received:', response.status);
    return response;
  },
  (error) => {
    console.error('Response error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Existing API functions
export const loginUser = (formData) => API.post("/auth/login", formData);
export const registerUser = (formData) => API.post("/auth/register", formData);
export const googleuser = (formData) => API.get("/auth/google");
export const setRole = (data) => API.post('/auth/set-role', data);
export const registerVendor = (formData) => API.post("/vendor/register", formData);
export const vendorstatus = () => API.get("/vendor/status");
export const fetchVendorProfile = () => API.get('/vendor/me');
export const testConnection = () => API.get("/test");
export const fetchVendorMeals = () => API.get('/vendor-meals');
export const createMeal = (mealData) => API.post('/vendor-meals-create', mealData);
export const updateMeal = (id, mealData) => API.put(`/vendor-meals-new/${id}`, mealData);
export const deleteMeal = (id) => API.delete(`/vendor-meals-delete/${id}`);
export const loginVendor = (formdata) => API.post("/vendor/login", formdata);
export const authVendor = () => API.get('/vendor/me');
export const authcustomer = () => API.get('/protected/customer-panel');
export const allmeals = () => API.get('/meals');
export const getmealbyId = (id) => API.get(`/meals/${id}`);
export const getProfile = () => API.get('/protected/profile/get');
export const updateprofile = (formData) => API.put('/protected/profile/update', formData);
export const updatepassword = (data) => API.put('/protected/profile/password', data);
export const delprofile = () => API.delete('/protected/profile/del');
export const logout = () => API.post('/protected/logout');
export const getCurrentUser = () => API.get('/auth/me');
export const addToCart = (mealId, quantity) => API.post('/protected/add/cart', { mealId, quantity });
export const getCart = () => API.get('/protected/get/cart');
export const updateCartItem = (mealId, quantity) => API.patch(`/protected/update/item/${mealId}`, { quantity });
export const removeCartItem = (mealId) => API.delete(`/protected/remove/item/${mealId}`);
export const clearCart = () => API.post("/protected/remove/cart");
export const getPreferences = () => API.get("/get/prefer");
export const updatePreferences = (data) => API.post("/update/prefer", data);
export const createCheckoutSession = (items) => API.post("/payment/create-checkout-session", { items });
export const createOrder = async (orderData) => API.post("/orders", orderData);

// 🏪 VENDOR ORDER ENDPOINTS
export const getVendorOrders = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== 'all') params.append('status', filters.status);
  if (filters.page) params.append('page', filters.page);
  if (filters.limit) params.append('limit', filters.limit);
  
  const url = `/vendor/orders${params.toString() ? `?${params.toString()}` : ''}`;
  console.log('getVendorOrders URL:', url);
  return API.get(url);
};

export const getVendorStats = () => API.get('/vendor/stats');
export const getVendorOrderById = (orderId) => API.get(`/vendor/orders/${orderId}`);
export const updateOrderStatus = (orderId, statusData) => API.put(`/vendor/orders/${orderId}/status`, statusData);

export const getAvailableOrders = () => API.get('/orders/available');
export const acceptOrder = (orderId) => API.put(`/orders/${orderId}/accept`)

export const savedata = (userID, data) => API.post('/mealsplan/save',{userID,data})

export const getMealPlan = (userId) => API.get(`/mealsplan/${userId}`);
export const saveMealPlan = (data) => API.post("/mealsplan/save", data);