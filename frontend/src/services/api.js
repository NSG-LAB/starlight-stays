// API Service for Starlight Stays
// Central edge routing through Spring Cloud API Gateway on port 8080

const GATEWAY_BASE = 'http://localhost:8080';
const EUREKA_BASE = 'http://localhost:8761';
const TOKEN_KEY = 'starlight_jwt_token';
const USER_KEY = 'starlight_user';
const ROLE_KEY = 'starlight_role';
const PERMS_KEY = 'starlight_permissions';

let currentToken = localStorage.getItem(TOKEN_KEY) || '';
let currentUser = localStorage.getItem(USER_KEY) || '';
let currentRole = localStorage.getItem(ROLE_KEY) || '';
let currentPermissions = JSON.parse(localStorage.getItem(PERMS_KEY) || '[]');

// Fallback & Event listeners
const circuitBreakerListeners = [];
const authStateListeners = [];

export function onCircuitBreakerFallback(callback) {
  circuitBreakerListeners.push(callback);
}

export function onAuthStateChange(callback) {
  authStateListeners.push(callback);
}

function notifyCircuitBreaker(details) {
  circuitBreakerListeners.forEach(fn => {
    try { fn(details); } catch (e) { console.error('Error in CB listener', e); }
  });
}

function notifyAuthChange(user) {
  authStateListeners.forEach(fn => {
    try { fn(user); } catch (e) { console.error('Error in Auth listener', e); }
  });
}

export function getToken() {
  return currentToken;
}

export function getCurrentUser() {
  return currentUser;
}

export function getCurrentRole() {
  if (!currentRole && currentToken) {
    const claims = parseJwt(currentToken);
    if (claims?.role) return claims.role;
  }
  return currentRole || 'GUEST';
}

export function getCurrentPermissions() {
  return currentPermissions || [];
}

export function hasRole(...roles) {
  const r = getCurrentRole();
  return roles.some(target => target.toUpperCase() === r.toUpperCase());
}

export function hasPermission(perm) {
  if (hasRole('SUPER_ADMIN', 'ADMIN')) return true;
  return (currentPermissions || []).includes(perm);
}

export function isAuthenticated() {
  return Boolean(currentToken);
}

export function parseJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

export function setSession(token, username, role = null, permissions = null) {
  currentToken = token;
  currentUser = username;
  const claims = parseJwt(token) || {};
  currentRole = role || claims.role || (username === 'admin' ? 'SUPER_ADMIN' : 'GUEST');
  currentPermissions = permissions || claims.permissions || [];
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, username);
  localStorage.setItem(ROLE_KEY, currentRole);
  localStorage.setItem(PERMS_KEY, JSON.stringify(currentPermissions));
  notifyAuthChange(username);
}

export function logout() {
  if (currentToken) {
    fetch(`${GATEWAY_BASE}/api/users/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${currentToken}` }
    }).catch(() => {});
  }
  currentToken = '';
  currentUser = '';
  currentRole = '';
  currentPermissions = [];
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(PERMS_KEY);
  notifyAuthChange(null);
}

/**
 * Enhanced fetch wrapper:
 * 1. Appends JWT Bearer token to protected calls
 * 2. Catches 503 circuit breaker fallback responses
 * 3. Catches 401 unauthorized responses
 */
export async function apiRequest(path, options = {}) {
  const url = path.startsWith('http') ? path : `${GATEWAY_BASE}${path}`;
  const headers = new Headers(options.headers || {});

  // Append token if available and not already set
  if (currentToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${currentToken}`);
  }

  // Default content type if body is object and method not GET
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
    options.body = JSON.stringify(options.body);
  }

  const fetchOptions = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, fetchOptions);

    // Handle 503 Circuit Breaker Service Unavailable
    if (response.status === 503) {
      let bodyText = '';
      try {
        bodyText = await response.text();
      } catch (e) {}
      
      const details = {
        status: 503,
        path,
        message: bodyText || 'Service Unavailable (Circuit Breaker Activated)',
        timestamp: new Date().toISOString(),
      };
      notifyCircuitBreaker(details);
      
      const error = new Error(`503 Circuit Breaker Triggered: ${details.message}`);
      error.status = 503;
      error.details = details;
      throw error;
    }

    // Handle 401 Unauthorized
    if (response.status === 401) {
      logout();
      const error = new Error('Session expired or unauthorized. Please log in.');
      error.status = 401;
      throw error;
    }

    return response;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      const details = {
        status: 503,
        path,
        message: 'Network error or downstream service unreachable.',
        timestamp: new Date().toISOString(),
      };
      notifyCircuitBreaker(details);
    }
    throw err;
  }
}

// 1. Authentication
export async function login(username, password) {
  const query = new URLSearchParams({ username, password }).toString();
  const response = await fetch(`${GATEWAY_BASE}/api/users/login?${query}`, {
    method: 'POST',
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || 'Invalid credentials');
  }

  const token = await response.text();
  setSession(token, username);
  return { token, username };
}

// 2. Room Catalog
export async function fetchRooms() {
  const response = await apiRequest('/api/rooms');
  if (!response.ok) {
    throw new Error(`Failed to load rooms: ${response.statusText}`);
  }
  return response.json();
}

export async function fetchRoomById(id) {
  const response = await apiRequest(`/api/rooms/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch room #${id}`);
  }
  return response.json();
}

// 3. Bookings
export async function createBooking({ roomId, guestName, checkInDate, checkOutDate, guestCount }) {
  const response = await apiRequest('/api/bookings', {
    method: 'POST',
    body: {
      roomId: Number(roomId),
      guestName,
      checkInDate,
      checkOutDate,
      guestCount: Number(guestCount) || 1,
    },
  });

  if (response.status === 409) {
    const conflictMsg = await response.text();
    const error = new Error(conflictMsg || 'Room is unavailable for selected dates.');
    error.status = 409;
    throw error;
  }

  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || 'Failed to create booking');
  }

  return response.json();
}

export async function getUserBookings(guestName = 'admin') {
  const response = await apiRequest(`/api/bookings/user/${encodeURIComponent(guestName)}`);
  if (!response.ok) {
    throw new Error('Failed to fetch reservations');
  }
  return response.json();
}

export async function cancelBooking(id) {
  const response = await apiRequest(`/api/bookings/${id}/cancel`, {
    method: 'PUT',
  });
  if (!response.ok) {
    throw new Error('Failed to cancel booking');
  }
  return response.text();
}

// 4. Asynchronous AMQP Booking Event simulation
export async function simulateBookingEvent(customPayload = null) {
  const response = await apiRequest('/api/bookings/test-event', {
    method: 'POST',
    body: customPayload,
  });
  if (!response.ok) {
    throw new Error('Failed to dispatch AMQP test event');
  }
  return response.text();
}

// 5. Resilience & Circuit Breaker testing
export async function testCircuitBreakerFallback() {
  const response = await apiRequest('/fallback/bookings', {
    method: 'POST',
  });
  return response.text();
}

// 6. Notifications & Vouchers (Phase 1)
export async function fetchNotifications(guestName = 'admin') {
  const response = await apiRequest(`/api/notifications/user/${encodeURIComponent(guestName)}`);
  if (!response.ok) {
    throw new Error('Failed to fetch notifications');
  }
  return response.json();
}

// 7. Guest Reviews & Ratings (Phase 3)
export async function fetchReviews(roomId) {
  const response = await apiRequest(`/api/reviews/room/${roomId}`);
  if (!response.ok) {
    return [];
  }
  return response.json();
}

export async function createReview({ roomId, guestName, rating, comment }) {
  const response = await apiRequest('/api/reviews', {
    method: 'POST',
    body: {
      roomId: Number(roomId),
      guestName,
      rating: Number(rating),
      comment
    }
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || 'Failed to submit review');
  }
  return response.json();
}

// 8. Admin Analytics & All Bookings (Phase 4)
export async function fetchAllBookings() {
  const response = await apiRequest('/api/bookings');
  if (!response.ok) {
    throw new Error('Failed to fetch all bookings');
  }
  return response.json();
}

// 9. Intelligent AI Concierge (Phase 3)
export async function getConciergeRecommendation({ travelStyle, guestCount, budgetPreference, preferredAmenities = [] }) {
  const response = await apiRequest('/api/concierge/recommend', {
    method: 'POST',
    body: {
      travelStyle,
      guestCount: Number(guestCount) || 2,
      budgetPreference,
      preferredAmenities
    }
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || 'Failed to generate AI concierge recommendation');
  }
  return response.json();
}

// 10. Discovery Server Health
export async function fetchEurekaServices() {
  try {
    const res = await fetch(`${EUREKA_BASE}/eureka/apps`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.applications?.application || [];
  } catch (err) {
    console.warn('Could not query Eureka directly:', err);
    return null;
  }
}

// 11. Luxury Add-ons & VIP Experiences (Phase 2)
export async function fetchAddons() {
  const response = await apiRequest('/api/addons');
  if (!response.ok) {
    throw new Error('Failed to load add-on experiences');
  }
  return response.json();
}

export async function attachAddon({ bookingId, addonCode, quantity = 1, specialRequests = '' }) {
  const response = await apiRequest('/api/addons/attach', {
    method: 'POST',
    body: {
      bookingId: Number(bookingId),
      addonCode,
      quantity: Number(quantity),
      specialRequests
    }
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || 'Failed to attach add-on experience');
  }
  return response.json();
}

export async function fetchBookingAddons(bookingId) {
  const response = await apiRequest(`/api/addons/booking/${bookingId}`);
  if (!response.ok) {
    return { addons: [], totalAddonsCost: 0 };
  }
  return response.json();
}

// 12. Real-Time VIP Concierge Live Chat (Phase 1)
export async function fetchChatHistory(channelId) {
  const response = await apiRequest(`/api/chat/history/${encodeURIComponent(channelId)}`);
  if (!response.ok) {
    return [];
  }
  return response.json();
}

export async function sendChatMessage({ channelId, sender, content, senderRole = 'GUEST' }) {
  const response = await apiRequest('/api/chat/send', {
    method: 'POST',
    body: {
      channelId,
      sender,
      content,
      senderRole
    }
  });
  if (!response.ok) {
    throw new Error('Failed to dispatch message');
  }
  return response.json();
}

// 13. Download Official Luxury PDF Voucher (Phase 3)
export async function downloadVoucherPdf(bookingId) {
  const token = getToken();
  const url = `${GATEWAY_BASE}/api/notifications/pdf/${bookingId}`;
  const response = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  if (!response.ok) {
    throw new Error('Failed to generate official PDF voucher');
  }
  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = `Starlight-Voucher-${bookingId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(downloadUrl);
}

// 14. OAuth2 / Social SSO & 2FA (Phase 4)
export async function socialLogin({ provider = 'Google', email = 'guest.vip@starlightstays.luxury', name = 'VIP Resident' } = {}) {
  const response = await fetch(`${GATEWAY_BASE}/api/users/oauth2/sso`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, email, name })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(err || 'Social SSO failed');
  }

  const data = await response.json();
  if (data.token) {
    setSession(data.token, data.username || email.split('@')[0]);
  }
  return data;
}

export async function setup2FA(username = 'admin') {
  const response = await apiRequest(`/api/users/2fa/setup?username=${encodeURIComponent(username)}`, {
    method: 'POST'
  });
  if (!response.ok) {
    throw new Error('Failed to initialize 2FA');
  }
  return response.json();
}

export async function verify2FA({ username = 'admin', code }) {
  const response = await apiRequest('/api/users/2fa/verify', {
    method: 'POST',
    body: { username, code }
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Verification failed' }));
    throw new Error(err.error || 'Invalid 2FA code');
  }
  return response.json();
}

// 15. Multi-Role HMS APIs (Auth, RBAC Admin, Check-In/Out, Housekeeping, Maintenance, Restaurant, Finance)
export async function loginJson(username, password) {
  const response = await fetch(`${GATEWAY_BASE}/api/users/login/json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Invalid credentials' }));
    throw new Error(err.error || 'Invalid credentials');
  }
  const data = await response.json();
  setSession(data.token, data.username, data.role, data.permissions);
  return data;
}

export async function registerGuest(payload) {
  const response = await fetch(`${GATEWAY_BASE}/api/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Registration failed' }));
    throw new Error(err.error || 'Registration failed');
  }
  const data = await response.json();
  setSession(data.token, data.username, data.role, data.permissions);
  return data;
}

export async function fetchMyProfile() {
  const res = await apiRequest('/api/users/profile');
  if (!res.ok) throw new Error('Failed to load profile');
  return res.json();
}

export async function updateMyProfile(payload) {
  const res = await apiRequest('/api/users/profile', { method: 'PUT', body: payload });
  if (!res.ok) throw new Error('Failed to update profile');
  return res.json();
}

export async function fetchAdminUsers(role = '') {
  const q = role ? `?role=${encodeURIComponent(role)}` : '';
  const res = await apiRequest(`/api/users/admin/users${q}`);
  if (!res.ok) throw new Error('Access denied or failed to fetch users');
  return res.json();
}

export async function createAdminUser(payload) {
  const res = await apiRequest('/api/users/admin/users', { method: 'POST', body: payload });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to create user');
  }
  return res.json();
}

export async function assignUserRole(userId, role) {
  const res = await apiRequest(`/api/users/admin/users/${userId}/role`, { method: 'PUT', body: { role } });
  if (!res.ok) throw new Error('Failed to assign role');
  return res.json();
}

export async function updateUserStatus(userId, accountStatus) {
  const res = await apiRequest(`/api/users/admin/users/${userId}/status`, { method: 'PUT', body: { accountStatus } });
  if (!res.ok) throw new Error('Failed to update user status');
  return res.json();
}

export async function fetchAuditLogs() {
  const res = await apiRequest('/api/users/admin/audit-logs');
  if (!res.ok) throw new Error('Failed to load audit logs');
  return res.json();
}

export async function checkInBooking(bookingId, roomId = null) {
  const res = await apiRequest(`/api/bookings/${bookingId}/checkin`, {
    method: 'PUT',
    body: roomId ? { roomId: Number(roomId) } : {}
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Check-in failed');
  }
  return res.json();
}

export async function checkOutBooking(bookingId, overrideUnpaid = false) {
  const res = await apiRequest(`/api/bookings/${bookingId}/checkout`, {
    method: 'PUT',
    body: { overrideUnpaid }
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Check-out failed');
  }
  return res.json();
}

export async function updateRoomDetails(roomId, payload) {
  const res = await apiRequest(`/api/rooms/${roomId}`, { method: 'PUT', body: payload });
  if (!res.ok) throw new Error('Failed to update room');
  return res.json();
}

export async function createRoom(payload) {
  const res = await apiRequest('/api/rooms', { method: 'POST', body: payload });
  if (!res.ok) throw new Error('Failed to create room');
  return res.json();
}

export async function deleteRoom(roomId) {
  const res = await apiRequest(`/api/rooms/${roomId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to deactivate room');
  return res.json();
}

export async function searchRoomAvailability({ checkIn, checkOut, city, category, minPrice, maxPrice } = {}) {
  const q = new URLSearchParams();
  if (checkIn) q.set('checkIn', checkIn);
  if (checkOut) q.set('checkOut', checkOut);
  if (city) q.set('city', city);
  if (category) q.set('category', category);
  if (minPrice) q.set('minPrice', minPrice);
  if (maxPrice) q.set('maxPrice', maxPrice);
  const res = await apiRequest(`/api/rooms/availability?${q.toString()}`);
  if (!res.ok) throw new Error('Failed to check room availability');
  return res.json();
}

export async function fetchHousekeepingTasks() {
  const res = await apiRequest('/api/housekeeping/tasks');
  if (!res.ok) throw new Error('Failed to fetch housekeeping tasks');
  return res.json();
}

export async function assignHousekeepingTask(payload) {
  const res = await apiRequest('/api/housekeeping/tasks', { method: 'POST', body: payload });
  if (!res.ok) throw new Error('Failed to assign housekeeping task');
  return res.json();
}

export async function updateHousekeepingStatus(taskId, taskStatus, notes = '') {
  const res = await apiRequest(`/api/housekeeping/tasks/${taskId}/status`, {
    method: 'PUT',
    body: { taskStatus, notes }
  });
  if (!res.ok) throw new Error('Failed to update housekeeping status');
  return res.json();
}

export async function fetchMaintenanceRequests() {
  const res = await apiRequest('/api/maintenance/requests');
  if (!res.ok) throw new Error('Failed to fetch maintenance requests');
  return res.json();
}

export async function createMaintenanceRequest(payload) {
  const res = await apiRequest('/api/maintenance/requests', { method: 'POST', body: payload });
  if (!res.ok) throw new Error('Failed to submit maintenance request');
  return res.json();
}

export async function updateMaintenanceStatus(requestId, payload) {
  const res = await apiRequest(`/api/maintenance/requests/${requestId}/status`, { method: 'PUT', body: payload });
  if (!res.ok) throw new Error('Failed to update maintenance status');
  return res.json();
}

export async function fetchRestaurantOrders() {
  const res = await apiRequest('/api/restaurant/orders');
  if (!res.ok) throw new Error('Failed to fetch restaurant orders');
  return res.json();
}

export async function createRestaurantOrder(payload) {
  const res = await apiRequest('/api/restaurant/orders', { method: 'POST', body: payload });
  if (!res.ok) throw new Error('Failed to create restaurant order');
  return res.json();
}

export async function updateRestaurantOrderStatus(orderId, orderStatus) {
  const res = await apiRequest(`/api/restaurant/orders/${orderId}/status`, {
    method: 'PUT',
    body: { orderStatus }
  });
  if (!res.ok) throw new Error('Failed to update order status');
  return res.json();
}

export async function fetchPayments() {
  const res = await apiRequest('/api/payments');
  if (!res.ok) throw new Error('Access denied or failed to load payments');
  return res.json();
}

export async function processPayment(payload) {
  const res = await apiRequest('/api/payments/process', { method: 'POST', body: payload });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Payment failed');
  }
  return res.json();
}

export async function refundPayment(paymentId, payload) {
  const res = await apiRequest(`/api/payments/${paymentId}/refund`, { method: 'POST', body: payload });
  if (!res.ok) throw new Error('Refund failed');
  return res.json();
}

export async function fetchFinancialReports() {
  const res = await apiRequest('/api/payments/reports');
  if (!res.ok) throw new Error('Failed to load financial reports');
  return res.json();
}

export async function fetchInvoices() {
  const res = await apiRequest('/api/invoices');
  if (!res.ok) throw new Error('Failed to load invoices');
  return res.json();
}

