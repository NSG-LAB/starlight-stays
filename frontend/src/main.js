import './index.css';
import { getNavItemsForRole, renderRoleView, trackRecentlyViewed } from './dashboards.js';
import { getLang, setLang, t, formatINR, formatDateDDMMYYYY, validateIndianMobile } from './i18n.js';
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
let pendingSearchFilter = {};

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
const langSelect = document.getElementById('lang-select');

const authModal = document.getElementById('auth-modal');
const authError = document.getElementById('auth-error');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const bookingModal = document.getElementById('booking-modal');
const bookingForm = document.getElementById('booking-form');
const bookingError = document.getElementById('booking-error');
const roomDetailsModal = document.getElementById('room-details-modal');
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

function navigateTo(viewId, searchFilter = {}) {
  activeView = viewId;
  pendingSearchFilter = searchFilter;
  updateShell();
}

function updateShell() {
  const authed = isAuthenticated();
  const user = getCurrentUser() || 'Guest';
  const role = authed ? getCurrentRole() : 'GUEST';

  document.getElementById('brand-sub').textContent = t('brandSub');
  btnOpenLogin.textContent = t('signIn');
  btnLogout.textContent = t('signOut');
  document.getElementById('bk-demo-notice').textContent = t('demoPaymentNotice');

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
      pendingSearchFilter = {};
      sidebar.classList.remove('open');
      updateShell();
    });
  });

  const currentItem = navItems.find(i => i.id === activeView);
  pageTitle.textContent = currentItem ? currentItem.label : 'Discover India';
  renderRoleView(activeView, viewContainer, {
    openBookingModal,
    openRoomDetailsModal,
    navigateTo,
    searchFilter: pendingSearchFilter,
    toast,
  });
}

async function openRoomDetailsModal(roomId) {
  if (!cachedRooms.length) cachedRooms = await fetchRooms().catch(() => []);
  const r = cachedRooms.find(item => item.id === Number(roomId));
  if (!r) return;
  trackRecentlyViewed(r.id);

  document.getElementById('rd-title').textContent = r.propertyName;
  document.getElementById('rd-body').innerHTML = `
    <div style="margin-bottom:10px;">
      <span class="badge badge-gold">${r.hotelCategory || 'Luxury Hotels'}</span>
      <span class="badge badge-info">${r.roomType}</span>
      <span class="badge">${'★'.repeat(r.starRating || 5)}</span>
    </div>
    <p style="margin:6px 0; font-size:0.88rem;"><strong>Location:</strong> ${r.address ? r.address + ', ' : ''}${r.city}, ${r.state} ${r.pinCode ? '- ' + r.pinCode : ''}</p>
    <p style="margin:6px 0; font-size:0.88rem;"><strong>Guest Rating:</strong> ★ ${r.guestRating || 4.8} / 5.0</p>
    <p style="margin:6px 0; font-size:0.88rem;"><strong>Amenities:</strong> ${r.amenities || 'Free Wi-Fi, Air Conditioning'}</p>
    <p style="margin:10px 0 0; font-size:1.15rem; font-weight:700; color:var(--navy);">${formatINR(r.nightlyRate)} / night <span style="font-size:0.78rem; font-weight:400;">+ 12% GST</span></p>
  `;
  const bookBtn = document.getElementById('btn-rd-book');
  bookBtn.onclick = () => {
    roomDetailsModal.classList.add('hidden');
    openBookingModal(r.id);
  };
  roomDetailsModal.classList.remove('hidden');
}

async function openBookingModal(preselectedRoomId = null) {
  bookingError.classList.add('hidden');
  if (!cachedRooms.length) cachedRooms = await fetchRooms().catch(() => []);
  const select = document.getElementById('bk-room-select');
  select.innerHTML = cachedRooms.filter(r => r.available).map(r =>
    `<option value="${r.id}" data-rate="${r.nightlyRate}">${r.propertyName} (${r.city || 'India'}) — ${formatINR(r.nightlyRate)}/night</option>`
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
  const cinStr = document.getElementById('bk-checkin').value;
  const coutStr = document.getElementById('bk-checkout').value;
  const d1 = new Date(cinStr);
  const d2 = new Date(coutStr);
  const nights = Math.max(0, Math.round((d2 - d1) / 86400000));
  const summary = document.getElementById('bk-price-summary');
  if (!nights || !rate) {
    summary.textContent = 'Select valid check-in and check-out dates.';
    return;
  }
  const base = rate * nights;
  const tax = Math.round(base * 0.12);
  const total = base + tax;
  summary.innerHTML = `
    <div><strong>Stay:</strong> ${formatDateDDMMYYYY(cinStr)} &rarr; ${formatDateDDMMYYYY(coutStr)} (${nights} night${nights > 1 ? 's' : ''})</div>
    <div><strong>Room Price:</strong> ${formatINR(base)} (${formatINR(rate)} &times; ${nights})</div>
    <div><strong>Taxes &amp; GST (12%):</strong> ${formatINR(tax)}</div>
    <div style="margin-top:4px; font-size:0.95rem; color:var(--navy);"><strong>Total Payable: ${formatINR(total)}</strong></div>
  `;
}

// Language Switcher
langSelect.value = getLang();
langSelect.addEventListener('change', () => {
  setLang(langSelect.value);
  updateShell();
});

// Event Listeners
document.getElementById('btn-toggle-sidebar').addEventListener('click', () => sidebar.classList.add('open'));
document.getElementById('btn-close-sidebar').addEventListener('click', () => sidebar.classList.remove('open'));
btnOpenLogin.addEventListener('click', () => authModal.classList.remove('hidden'));
document.getElementById('btn-close-auth').addEventListener('click', () => authModal.classList.add('hidden'));
btnLogout.addEventListener('click', () => { logout(); disconnectWebSocket(); toast('Signed out'); });
btnNewBooking.addEventListener('click', () => openBookingModal());
document.getElementById('btn-close-booking').addEventListener('click', () => bookingModal.classList.add('hidden'));
document.getElementById('btn-cancel-booking-modal').addEventListener('click', () => bookingModal.classList.add('hidden'));
document.getElementById('btn-close-rd').addEventListener('click', () => roomDetailsModal.classList.add('hidden'));
document.getElementById('btn-rd-close-footer').addEventListener('click', () => roomDetailsModal.classList.add('hidden'));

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
    toast(`Namaste ${res.username}! (${res.role})`, 'success');
    connectWebSocket();
  } catch (err) {
    authError.textContent = err.message;
    authError.classList.remove('hidden');
  }
});

registerForm.addEventListener('submit', async e => {
  e.preventDefault();
  authError.classList.add('hidden');
  const pass = document.getElementById('reg-password').value;
  const confirm = document.getElementById('reg-confirm-password').value;
  const phone = document.getElementById('reg-phone').value.trim();

  if (pass !== confirm) {
    authError.textContent = 'Passwords do not match.';
    authError.classList.remove('hidden');
    return;
  }
  if (!validateIndianMobile(phone)) {
    authError.textContent = 'Please enter a valid 10-digit Indian mobile number (+91).';
    authError.classList.remove('hidden');
    return;
  }

  try {
    const res = await registerGuest({
      username: document.getElementById('reg-username').value.trim(),
      fullName: document.getElementById('reg-fullname').value.trim(),
      email: document.getElementById('reg-email').value.trim(),
      phone,
      password: pass,
    });
    authModal.classList.add('hidden');
    toast(`Welcome ${res.fullName || res.username}! Account created.`, 'success');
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
    toast(`Demo Reservation #${bk.id} confirmed! Total: ${formatINR(bk.totalAmount)}`, 'success');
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
    `).join('') : '<div class="state-box">No vouchers yet.</div>';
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
    <div class="card" style="padding:8px 12px; background:${m.senderRole === 'BUTLER_BOT' ? 'var(--surface-alt)' : '#eff6ff'};">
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
