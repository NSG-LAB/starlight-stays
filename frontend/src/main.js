import './index.css';
import { getNavItemsForRole, renderRoleView } from './dashboards.js';
import {
  loginJson,
  registerGuest,
  logout,
  isAuthenticated,
  getCurrentUser,
  getCurrentRole,
  onAuthStateChange,
  fetchRooms,
  createBooking,
  fetchNotifications,
  downloadVoucherPdf,
  fetchChatHistory,
  sendChatMessage,
} from './services/api.js';
import { connectWebSocket, disconnectWebSocket, onPaymentEvent, onConnectionStatusChange } from './services/websocket.js';

let activeView = '';
let cachedRooms = [];

const sidebar = document.getElementById('app-sidebar');
const sidebarNav = document.getElementById('sidebar-nav');
const viewContainer = document.getElementById('view-container');
const pageTitle = document.getElementById('page-title');
const navAvatar = document.getElementById('nav-avatar');
const navUsername = document.getElementById('nav-username');
const navRoleBadge = document.getElementById('nav-role-badge');
const btnOpenLogin = document.getElementById('btn-open-login');
const btnLogout = document.getElementById('btn-logout');
const btnNewBooking = document.getElementById('btn-new-booking');

const authModal = document.getElementById('auth-modal');
const authError = document.getElementById('auth-error');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const bookingModal = document.getElementById('booking-modal');
const bookingForm = document.getElementById('booking-form');
const bookingError = document.getElementById('booking-error');
const notifModal = document.getElementById('notifications-modal');
const chatModal = document.getElementById('chat-modal');

function toast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function updateShell() {
  const authed = isAuthenticated();
  const user = getCurrentUser() || 'Guest';
  const role = authed ? getCurrentRole() : 'GUEST';

  navUsername.textContent = user;
  navAvatar.textContent = user.charAt(0).toUpperCase();
  navRoleBadge.textContent = role;
  btnOpenLogin.classList.toggle('hidden', authed);
  btnLogout.classList.toggle('hidden', !authed);

  const canBook = ['SUPER_ADMIN', 'ADMIN', 'HOTEL_MANAGER', 'RECEPTIONIST', 'GUEST'].includes(role.toUpperCase());
  btnNewBooking.classList.toggle('hidden', !canBook);

  const navItems = getNavItemsForRole(role);
  if (!navItems.some(i => i.id === activeView)) {
    activeView = navItems[0].id;
  }

  sidebarNav.innerHTML = navItems.map(item => `
    <button class="nav-item ${item.id === activeView ? 'active' : ''}" data-view="${item.id}">
      ${item.label}
    </button>
  `).join('');

  sidebarNav.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      activeView = btn.dataset.view;
      sidebar.classList.remove('open');
      updateShell();
    });
  });

  const currentItem = navItems.find(i => i.id === activeView);
  pageTitle.textContent = currentItem ? currentItem.label : 'Dashboard';
  renderRoleView(activeView, viewContainer, { openBookingModal, toast });
}

async function openBookingModal(preselectedRoomId = null) {
  bookingError.classList.add('hidden');
  if (!cachedRooms.length) {
    cachedRooms = await fetchRooms().catch(() => []);
  }
  const select = document.getElementById('bk-room-select');
  select.innerHTML = cachedRooms.filter(r => r.available).map(r =>
    `<option value="${r.id}" data-rate="${r.nightlyRate}">${r.propertyName} — $${r.nightlyRate}/night</option>`
  ).join('');
  if (preselectedRoomId) select.value = String(preselectedRoomId);

  const today = new Date();
  const cin = new Date(today); cin.setDate(today.getDate() + 1);
  const cout = new Date(today); cout.setDate(today.getDate() + 3);
  document.getElementById('bk-checkin').value = cin.toISOString().split('T')[0];
  document.getElementById('bk-checkout').value = cout.toISOString().split('T')[0];
  document.getElementById('bk-guest-name').value = getCurrentUser() || '';
  updatePriceSummary();
  bookingModal.classList.remove('hidden');
}

function updatePriceSummary() {
  const select = document.getElementById('bk-room-select');
  const rate = Number(select.selectedOptions[0]?.dataset.rate || 0);
  const d1 = new Date(document.getElementById('bk-checkin').value);
  const d2 = new Date(document.getElementById('bk-checkout').value);
  const nights = Math.max(0, Math.round((d2 - d1) / 86400000));
  const summary = document.getElementById('bk-price-summary');
  if (!nights || !rate) {
    summary.textContent = 'Select valid check-in and check-out dates.';
    return;
  }
  const sub = rate * nights;
  const tax = +(sub * 0.12).toFixed(2);
  summary.innerHTML = `${nights} night(s) &times; $${rate} = $${sub.toFixed(2)} + $${tax.toFixed(2)} tax (12%) = <strong>$${(sub + tax).toFixed(2)}</strong>`;
}

// Event Listeners
document.getElementById('btn-toggle-sidebar').addEventListener('click', () => sidebar.classList.add('open'));
document.getElementById('btn-close-sidebar').addEventListener('click', () => sidebar.classList.remove('open'));
btnOpenLogin.addEventListener('click', () => authModal.classList.remove('hidden'));
document.getElementById('btn-close-auth').addEventListener('click', () => authModal.classList.add('hidden'));
btnLogout.addEventListener('click', () => { logout(); disconnectWebSocket(); toast('Signed out'); });
btnNewBooking.addEventListener('click', () => openBookingModal());
document.getElementById('btn-close-booking').addEventListener('click', () => bookingModal.classList.add('hidden'));
document.getElementById('btn-cancel-booking-modal').addEventListener('click', () => bookingModal.classList.add('hidden'));

document.getElementById('tab-login-btn').addEventListener('click', () => {
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
  authError.classList.add('hidden');
});
document.getElementById('tab-register-btn').addEventListener('click', () => {
  registerForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
  authError.classList.add('hidden');
});

document.getElementById('login-role-preset').addEventListener('change', e => {
  if (!e.target.value) return;
  const [u, p] = e.target.value.split('|');
  document.getElementById('login-username').value = u;
  document.getElementById('login-password').value = p;
});

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  authError.classList.add('hidden');
  try {
    const res = await loginJson(document.getElementById('login-username').value.trim(), document.getElementById('login-password').value);
    authModal.classList.add('hidden');
    toast(`Signed in as ${res.username} (${res.role})`, 'success');
    connectWebSocket();
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden');
  }
});

registerForm.addEventListener('submit', async e => {
  e.preventDefault();
  authError.classList.add('hidden');
  try {
    const res = await registerGuest({
      username: document.getElementById('reg-username').value.trim(),
      fullName: document.getElementById('reg-fullname').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      phone: document.getElementById('reg-phone').value.trim(),
      password: document.getElementById('reg-password').value,
    });
    authModal.classList.add('hidden');
    toast(`Welcome ${res.username}! Account created.`, 'success');
    connectWebSocket();
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden');
  }
});

['bk-room-select', 'bk-checkin', 'bk-checkout'].forEach(id => {
  document.getElementById(id).addEventListener('change', updatePriceSummary);
});

bookingForm.addEventListener('submit', async e => {
  e.preventDefault();
  bookingError.classList.add('hidden');
  const btn = document.getElementById('btn-submit-booking');
  btn.disabled = true;
  try {
    const bk = await createBooking({
      roomId: document.getElementById('bk-room-select').value,
      guestName: document.getElementById('bk-guest-name').value.trim(),
      checkInDate: document.getElementById('bk-checkin').value,
      checkOutDate: document.getElementById('bk-checkout').value,
      guestCount: document.getElementById('bk-guests').value,
    });
    bookingModal.classList.add('hidden');
    toast(`Reservation #${bk.id} confirmed!`, 'success');
    updateShell();
  } catch (err) {
    bookingError.textContent = err.message;
    bookingError.classList.remove('hidden');
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-open-notifications').addEventListener('click', async () => {
  notifModal.classList.remove('hidden');
  const body = document.getElementById('notifications-body');
  body.innerHTML = '<div class="state-box">Loading...</div>';
  try {
    const list = await fetchNotifications(getCurrentUser() || 'admin');
    body.innerHTML = list.length ? list.map(n => `
      <div class="card" style="margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${n.voucherCode || 'Notification'}</strong>
          ${n.bookingId ? `<button class="btn btn-sm btn-secondary dl-vchr" data-id="${n.bookingId}">PDF</button>` : ''}
        </div>
        <div style="font-size:0.82rem; color:var(--text-muted); margin-top:4px;">${n.message || ''}</div>
      </div>
    `).join('') : '<div class="state-box">No notifications yet.</div>';
    body.querySelectorAll('.dl-vchr').forEach(b => b.addEventListener('click', () => downloadVoucherPdf(b.dataset.id)));
  } catch (err) {
    body.innerHTML = `<div class="alert-error">${err.message}</div>`;
  }
});
document.getElementById('btn-close-notifications').addEventListener('click', () => notifModal.classList.add('hidden'));

const chatChannel = () => `vip-${getCurrentUser() || 'guest'}`;
async function loadChat() {
  const box = document.getElementById('chat-messages');
  const msgs = await fetchChatHistory(chatChannel()).catch(() => []);
  box.innerHTML = msgs.length ? msgs.map(m => `
    <div class="card" style="padding:8px 12px; background:${m.senderRole === 'BUTLER_BOT' ? 'var(--surface-alt)' : 'rgba(59,130,246,0.15)'};">
      <div style="font-size:0.72rem; color:var(--text-muted);">${m.sender}</div>
      <div style="font-size:0.86rem;">${m.content}</div>
    </div>
  `).join('') : '<div class="state-box">Start a conversation with Lord Alistair.</div>';
  box.scrollTop = box.scrollHeight;
}
document.getElementById('btn-open-chat').addEventListener('click', () => { chatModal.classList.remove('hidden'); loadChat(); });
document.getElementById('btn-close-chat').addEventListener('click', () => chatModal.classList.add('hidden'));
document.getElementById('chat-form').addEventListener('submit', async e => {
  e.preventDefault();
  const input = document.getElementById('chat-input');
  const content = input.value.trim();
  if (!content) return;
  input.value = '';
  await sendChatMessage({ channelId: chatChannel(), sender: getCurrentUser() || 'Guest', content });
  await loadChat();
  setTimeout(loadChat, 800);
});

onConnectionStatusChange(connected => {
  document.getElementById('ws-status-dot').classList.toggle('ok', connected);
  document.getElementById('ws-status-text').textContent = connected ? 'WS: Connected' : 'WS: Disconnected';
});
onPaymentEvent(evt => toast(`Payment ${evt.status || 'Updated'} (${evt.bookingReference || ''})`, evt.status === 'FAILED' ? 'error' : 'success'));
onAuthStateChange(() => updateShell());

async function init() {
  if (!isAuthenticated()) {
    try { await loginJson('admin', 'password'); } catch {}
  }
  updateShell();
  connectWebSocket();
}

init();
