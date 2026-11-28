import {
  getCurrentUser,
  getCurrentRole,
  fetchRooms,
  fetchAllBookings,
  getUserBookings,
  fetchAdminUsers,
  createAdminUser,
  assignUserRole,
  updateUserStatus,
  fetchAuditLogs,
  checkInBooking,
  checkOutBooking,
  cancelBooking,
  updateRoomDetails,
  createRoom,
  deleteRoom,
  searchRoomAvailability,
  fetchHousekeepingTasks,
  assignHousekeepingTask,
  updateHousekeepingStatus,
  fetchMaintenanceRequests,
  createMaintenanceRequest,
  updateMaintenanceStatus,
  fetchRestaurantOrders,
  createRestaurantOrder,
  updateRestaurantOrderStatus,
  fetchPayments,
  processPayment,
  refundPayment,
  fetchFinancialReports,
  fetchInvoices,
  fetchMyProfile,
  updateMyProfile,
  fetchReviews,
  createReview,
  getConciergeRecommendation,
  downloadVoucherPdf,
} from './services/api.js';

import penthouseImg from './assets/penthouse.jpg';
import nebulaImg from './assets/nebula.jpg';
import auroraImg from './assets/aurora.jpg';
import waterfrontImg from './assets/waterfront.jpg';

const ROOM_IMAGES = { 1: penthouseImg, 2: nebulaImg, 3: auroraImg, 4: penthouseImg, 5: waterfrontImg, 6: nebulaImg };
const ROLES = ['SUPER_ADMIN', 'HOTEL_MANAGER', 'RECEPTIONIST', 'GUEST', 'HOUSEKEEPING_STAFF', 'ACCOUNTANT', 'RESTAURANT_STAFF', 'MAINTENANCE_STAFF'];

export function getNavItemsForRole(role) {
  const r = (role || 'GUEST').toUpperCase();
  const map = {
    SUPER_ADMIN: [
      { id: 'overview', label: 'Admin Dashboard' },
      { id: 'users', label: 'Users & Roles' },
      { id: 'bookings', label: 'Reservations' },
      { id: 'rooms', label: 'Rooms & Pricing' },
      { id: 'finance', label: 'Finance & Invoices' },
      { id: 'housekeeping', label: 'Housekeeping' },
      { id: 'maintenance', label: 'Maintenance' },
      { id: 'restaurant', label: 'Restaurant' },
      { id: 'reviews', label: 'Reviews & Complaints' },
      { id: 'audit', label: 'Audit Logs' },
      { id: 'profile', label: 'Profile' },
    ],
    HOTEL_MANAGER: [
      { id: 'overview', label: 'Manager Dashboard' },
      { id: 'bookings', label: 'Reservations' },
      { id: 'rooms', label: 'Rooms & Pricing' },
      { id: 'finance', label: 'Financial Reports' },
      { id: 'housekeeping', label: 'Housekeeping' },
      { id: 'maintenance', label: 'Maintenance' },
      { id: 'restaurant', label: 'Restaurant Orders' },
      { id: 'reviews', label: 'Reviews & Complaints' },
      { id: 'profile', label: 'Profile' },
    ],
    RECEPTIONIST: [
      { id: 'bookings', label: 'Arrivals & Check-In/Out' },
      { id: 'rooms', label: 'Room Availability' },
      { id: 'register_guest', label: 'Register Guest' },
      { id: 'housekeeping', label: 'Housekeeping' },
      { id: 'profile', label: 'Profile' },
    ],
    GUEST: [
      { id: 'rooms', label: 'Browse Suites' },
      { id: 'bookings', label: 'My Bookings & Invoices' },
      { id: 'concierge', label: 'AI Concierge' },
      { id: 'reviews', label: 'Reviews & Feedback' },
      { id: 'profile', label: 'My Profile' },
    ],
    HOUSEKEEPING_STAFF: [
      { id: 'housekeeping', label: 'Cleaning Tasks' },
      { id: 'rooms', label: 'Room Status' },
      { id: 'maintenance', label: 'Report Damage' },
      { id: 'profile', label: 'Profile' },
    ],
    ACCOUNTANT: [
      { id: 'finance', label: 'Financial Reports & Ledger' },
      { id: 'bookings', label: 'Bookings Summary' },
      { id: 'profile', label: 'Profile' },
    ],
    RESTAURANT_STAFF: [
      { id: 'restaurant', label: 'Kitchen & Room Orders' },
      { id: 'profile', label: 'Profile' },
    ],
    MAINTENANCE_STAFF: [
      { id: 'maintenance', label: 'Repair Requests' },
      { id: 'rooms', label: 'Room Status' },
      { id: 'profile', label: 'Profile' },
    ],
  };
  return map[r] || map.GUEST;
}

function badgeClass(status = '') {
  const s = status.toUpperCase();
  if (['CONFIRMED', 'AVAILABLE', 'COMPLETED', 'CLEAN', 'INSPECTED', 'SERVED', 'ACTIVE', 'ISSUED', 'RESOLVED'].includes(s)) return 'badge-success';
  if (['CHECKED_IN', 'CLEANING', 'PREPARING', 'READY', 'IN_PROGRESS', 'LOW'].includes(s)) return 'badge-info';
  if (['DIRTY', 'PENDING', 'MEDIUM', 'HIGH'].includes(s)) return 'badge-warning';
  if (['CANCELLED', 'CANCELLED_PAYMENT_FAILED', 'FAILED', 'MAINTENANCE', 'CRITICAL', 'INACTIVE', 'OPEN', 'REFUNDED'].includes(s)) return 'badge-danger';
  return '';
}

function kpi(label, value) {
  return `<div class="card"><div class="kpi-label">${label}</div><div class="kpi-value">${value}</div></div>`;
}

export async function renderRoleView(viewId, container, { openBookingModal, toast }) {
  const role = getCurrentRole().toUpperCase();
  const user = getCurrentUser();
  container.innerHTML = `<div class="state-box">Loading ${viewId.replace('_', ' ')}...</div>`;

  try {
    if (viewId === 'overview') {
      const [bookings, rooms, report] = await Promise.all([
        fetchAllBookings().catch(() => []),
        fetchRooms().catch(() => []),
        fetchFinancialReports().catch(() => ({ totalRevenue: 0, dailyRevenue: 0, totalInvoices: 0 })),
      ]);
      const users = (role === 'SUPER_ADMIN' || role === 'ADMIN') ? await fetchAdminUsers().catch(() => []) : null;
      const checkedIn = bookings.filter(b => b.status === 'CHECKED_IN').length;
      const confirmed = bookings.filter(b => b.status === 'CONFIRMED').length;
      const availableRooms = rooms.filter(r => r.available).length;

      container.innerHTML = `
        <div class="kpi-grid">
          ${kpi('Total Revenue', `$${Number(report.totalRevenue || 0).toLocaleString()}`)}
          ${kpi('Confirmed / Checked In', `${confirmed} / ${checkedIn}`)}
          ${kpi('Available Suites', `${availableRooms} / ${rooms.length}`)}
          ${users ? kpi('Total Users', users.length) : kpi('Daily Revenue', `$${Number(report.dailyRevenue || 0).toLocaleString()}`)}
        </div>
        <div class="card">
          <h3 style="margin:0 0 10px; font-size:0.95rem;">Recent Reservations</h3>
          ${renderBookingsTable(bookings.slice(0, 8), role, true)}
        </div>
      `;
      bindBookingActions(container, viewId, { openBookingModal, toast });
    } else if (viewId === 'rooms') {
      let rooms = await fetchRooms();
      const canEdit = role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'HOTEL_MANAGER';
      const canBook = role === 'GUEST' || role === 'RECEPTIONIST' || role === 'HOTEL_MANAGER' || role === 'SUPER_ADMIN' || role === 'ADMIN';
      container.innerHTML = `
        ${canEdit ? `
          <div class="card" style="margin-bottom:16px;">
            <h3 style="margin:0 0 10px; font-size:0.95rem;">Add New Suite / Room</h3>
            <form id="add-room-form" class="form-grid">
              <input id="nr-name" class="form-input" placeholder="Suite Name" required />
              <input id="nr-num" class="form-input" placeholder="Room # (e.g. 501)" required />
              <select id="nr-type" class="form-input"><option>Penthouse</option><option>Villa</option><option>Chalet</option><option>Studio</option><option>Bungalow</option></select>
              <input id="nr-rate" type="number" min="50" class="form-input" placeholder="Nightly Rate ($)" required />
              <button type="submit" class="btn btn-primary">+ Add Room</button>
            </form>
          </div>
        ` : ''}
        <div class="card" style="margin-bottom:16px; display:flex; flex-wrap:wrap; gap:10px; align-items:flex-end;">
          <div><label class="form-label">Search</label><input id="room-search" class="form-input" placeholder="Suite or type..." style="width:200px;" /></div>
          <div><label class="form-label">Check-In</label><input id="avail-cin" type="date" class="form-input" style="width:155px;" /></div>
          <div><label class="form-label">Check-Out</label><input id="avail-cout" type="date" class="form-input" style="width:155px;" /></div>
          <button id="btn-check-avail" class="btn btn-primary btn-sm">Check Availability</button>
          <select id="room-avail-filter" class="form-input" style="width:150px;">
            <option value="all">All Suites</option>
            <option value="avail">Available Only</option>
          </select>
        </div>
        <div id="rooms-grid" class="card-grid"></div>
      `;
      if (canEdit) {
        document.getElementById('add-room-form').addEventListener('submit', async e => {
          e.preventDefault();
          await createRoom({
            propertyName: document.getElementById('nr-name').value.trim(),
            roomNumber: document.getElementById('nr-num').value.trim(),
            roomType: document.getElementById('nr-type').value,
            nightlyRate: Number(document.getElementById('nr-rate').value),
            available: true,
          });
          toast('Room created', 'success');
          renderRoleView(viewId, container, { openBookingModal, toast });
        });
      }
      const renderGrid = () => {
        const q = (document.getElementById('room-search').value || '').toLowerCase();
        const f = document.getElementById('room-avail-filter').value;
        const filtered = rooms.filter(r =>
          (!q || r.propertyName.toLowerCase().includes(q) || (r.roomType || '').toLowerCase().includes(q)) &&
          (f === 'all' || r.available)
        );
        const grid = document.getElementById('rooms-grid');
        if (!filtered.length) {
          grid.innerHTML = `<div class="state-box" style="grid-column:1/-1;">No suites match your criteria.</div>`;
          return;
        }
        grid.innerHTML = filtered.map(r => `
          <div class="card">
            <img class="room-img" src="${ROOM_IMAGES[r.id] || penthouseImg}" alt="${r.propertyName}" loading="lazy" />
            <div style="display:flex; justify-content:space-between; align-items:start; gap:8px;">
              <div>
                <div style="font-weight:600;">${r.propertyName}</div>
                <div style="font-size:0.78rem; color:var(--text-muted);">Room #${r.roomNumber || r.id} &bull; ${r.roomType} &bull; Floor ${r.floorNumber || 1}</div>
              </div>
              <span class="badge ${badgeClass(r.roomStatus || (r.available ? 'AVAILABLE' : 'OCCUPIED'))}">${r.roomStatus || (r.available ? 'AVAILABLE' : 'OCCUPIED')}</span>
            </div>
            <div style="margin:12px 0; font-size:1.1rem; font-weight:700;">$${r.nightlyRate} <span style="font-size:0.78rem; font-weight:400; color:var(--text-muted);">/ night</span></div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              ${canBook && r.available ? `<button class="btn btn-primary btn-sm book-suite-btn" data-id="${r.id}">Reserve</button>` : ''}
              ${canEdit ? `
                <input type="number" class="form-input rate-input" data-id="${r.id}" value="${r.nightlyRate}" style="width:85px; padding:4px 8px;" />
                <button class="btn btn-secondary btn-sm save-rate-btn" data-id="${r.id}">Save</button>
                <button class="btn btn-danger btn-sm del-room-btn" data-id="${r.id}">Delete</button>
              ` : ''}
            </div>
          </div>
        `).join('');
        grid.querySelectorAll('.book-suite-btn').forEach(b => b.addEventListener('click', () => openBookingModal(b.dataset.id)));
        grid.querySelectorAll('.save-rate-btn').forEach(b => b.addEventListener('click', async () => {
          const val = Number(grid.querySelector(`.rate-input[data-id="${b.dataset.id}"]`).value);
          await updateRoomDetails(b.dataset.id, { nightlyRate: val });
          toast('Room rate updated', 'success');
          renderRoleView(viewId, container, { openBookingModal, toast });
        }));
        grid.querySelectorAll('.del-room-btn').forEach(b => b.addEventListener('click', async () => {
          await deleteRoom(b.dataset.id);
          toast('Room deactivated', 'success');
          renderRoleView(viewId, container, { openBookingModal, toast });
        }));
      };
      document.getElementById('btn-check-avail').addEventListener('click', async () => {
        const cin = document.getElementById('avail-cin').value;
        const cout = document.getElementById('avail-cout').value;
        rooms = await searchRoomAvailability(cin, cout);
        toast(`Found ${rooms.length} available suite(s)`, 'success');
        renderGrid();
      });
      document.getElementById('room-search').addEventListener('input', renderGrid);
      document.getElementById('room-avail-filter').addEventListener('change', renderGrid);
      renderGrid();
    } else if (viewId === 'bookings') {
      const bookings = role === 'GUEST' ? await getUserBookings(user) : await fetchAllBookings();
      container.innerHTML = renderBookingsTable(bookings, role, false);
      bindBookingActions(container, viewId, { openBookingModal, toast });
    } else if (viewId === 'register_guest') {
      container.innerHTML = `
        <div class="card" style="max-width:640px;">
          <h3 style="margin:0 0 12px;">Register Walk-In Guest</h3>
          <form id="walkin-form" class="form-grid">
            <div class="form-group"><label class="form-label">Username</label><input id="wk-user" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Full Name</label><input id="wk-name" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Email</label><input id="wk-email" type="email" class="form-input" required /></div>
            <div class="form-group"><label class="form-label">Phone</label><input id="wk-phone" class="form-input" /></div>
            <div class="form-group"><label class="form-label">ID / Passport</label><input id="wk-idnum" class="form-input" /></div>
            <div style="display:flex; align-items:flex-end; margin-bottom:12px;"><button type="submit" class="btn btn-primary" style="width:100%;">Register Guest</button></div>
          </form>
        </div>
      `;
      document.getElementById('walkin-form').addEventListener('submit', async e => {
        e.preventDefault();
        await createAdminUser({
          username: document.getElementById('wk-user').value.trim(),
          fullName: document.getElementById('wk-name').value.trim(),
          email: document.getElementById('wk-email').value.trim(),
          phone: document.getElementById('wk-phone').value.trim(),
          identificationNumber: document.getElementById('wk-idnum').value.trim(),
          role: 'GUEST',
        });
        toast('Guest account registered', 'success');
        e.target.reset();
      });
    } else if (viewId === 'users') {
      const users = await fetchAdminUsers();
      container.innerHTML = `
        <div class="card" style="margin-bottom:16px;">
          <h3 style="margin:0 0 10px; font-size:0.95rem;">Create User Account</h3>
          <form id="admin-user-form" class="form-grid">
            <input id="au-user" class="form-input" placeholder="Username" required />
            <input id="au-name" class="form-input" placeholder="Full Name" required />
            <input id="au-email" type="email" class="form-input" placeholder="Email" required />
            <input id="au-pass" type="password" class="form-input" placeholder="Password" value="Staff@123" required />
            <select id="au-role" class="form-input">${ROLES.map(r => `<option value="${r}">${r}</option>`).join('')}</select>
            <button type="submit" class="btn btn-primary">Create User</button>
          </form>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Username</th><th>Full Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td>#${u.id}</td>
                  <td><strong>${u.username}</strong></td>
                  <td>${u.fullName || '—'}</td>
                  <td>${u.email || '—'}</td>
                  <td>
                    <select class="form-input role-sel" data-id="${u.id}" style="padding:4px 8px; min-width:155px;">
                      ${ROLES.map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                    </select>
                  </td>
                  <td><span class="badge ${badgeClass(u.accountStatus)}">${u.accountStatus}</span></td>
                  <td><button class="btn btn-sm btn-secondary toggle-u-btn" data-id="${u.id}" data-next="${u.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'}">${u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('admin-user-form').addEventListener('submit', async e => {
        e.preventDefault();
        await createAdminUser({
          username: document.getElementById('au-user').value.trim(),
          fullName: document.getElementById('au-name').value.trim(),
          email: document.getElementById('au-email').value.trim(),
          password: document.getElementById('au-pass').value,
          role: document.getElementById('au-role').value,
        });
        toast('User created', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      });
      container.querySelectorAll('.role-sel').forEach(s => s.addEventListener('change', async () => {
        await assignUserRole(s.dataset.id, s.value);
        toast('Role updated', 'success');
      }));
      container.querySelectorAll('.toggle-u-btn').forEach(b => b.addEventListener('click', async () => {
        await updateUserStatus(b.dataset.id, b.dataset.next);
        toast('Account status updated', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      }));
    } else if (viewId === 'housekeeping') {
      const tasks = await fetchHousekeepingTasks();
      const canAssign = ['SUPER_ADMIN', 'ADMIN', 'HOTEL_MANAGER', 'RECEPTIONIST'].includes(role);
      const canUpdate = ['SUPER_ADMIN', 'ADMIN', 'HOTEL_MANAGER', 'HOUSEKEEPING_STAFF'].includes(role);
      const statuses = ['DIRTY', 'CLEANING', 'CLEAN', 'INSPECTED', 'MAINTENANCE'];
      container.innerHTML = `
        ${canAssign ? `
          <div class="card" style="margin-bottom:16px; display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
            <input id="hk-room-in" type="number" min="1" value="1" class="form-input" style="width:110px;" placeholder="Room ID" />
            <input id="hk-notes-in" class="form-input" style="flex:1; min-width:200px;" placeholder="Cleaning instructions..." />
            <button id="hk-assign-btn" class="btn btn-primary btn-sm">+ Assign Cleaning Task</button>
          </div>
        ` : ''}
        <div class="table-wrap">
          <table>
            <thead><tr><th>Task</th><th>Suite</th><th>Assigned Staff</th><th>Notes</th><th>Status</th>${canUpdate ? '<th>Update</th>' : ''}</tr></thead>
            <tbody>
              ${tasks.length ? tasks.map(t => `
                <tr>
                  <td>#${t.taskId}</td>
                  <td>${t.room?.propertyName || 'Room #' + t.room?.id}</td>
                  <td>${t.assignedStaffName || 'Unassigned'}</td>
                  <td>${t.notes || '—'}</td>
                  <td><span class="badge ${badgeClass(t.taskStatus)}">${t.taskStatus}</span></td>
                  ${canUpdate ? `<td>
                    <select class="form-input hk-sel" data-id="${t.taskId}" style="padding:4px 8px; width:135px;">
                      ${statuses.map(s => `<option value="${s}" ${t.taskStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>` : ''}
                </tr>
              `).join('') : `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No housekeeping tasks found.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('hk-assign-btn')?.addEventListener('click', async () => {
        await assignHousekeepingTask({
          roomId: Number(document.getElementById('hk-room-in').value),
          taskStatus: 'DIRTY',
          notes: document.getElementById('hk-notes-in').value || 'Routine turnover',
        });
        toast('Housekeeping task assigned', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      });
      container.querySelectorAll('.hk-sel').forEach(s => s.addEventListener('change', async () => {
        await updateHousekeepingStatus(s.dataset.id, s.value);
        toast(`Status set to ${s.value}`, 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      }));
    } else if (viewId === 'maintenance') {
      const reqs = await fetchMaintenanceRequests().catch(() => []);
      const canRepair = ['SUPER_ADMIN', 'ADMIN', 'HOTEL_MANAGER', 'MAINTENANCE_STAFF'].includes(role);
      container.innerHTML = `
        <div class="card" style="margin-bottom:16px;">
          <h3 style="margin:0 0 10px; font-size:0.95rem;">Report Facility Issue</h3>
          <form id="maint-create-form" class="form-grid">
            <input id="mr-room" type="number" min="1" value="1" class="form-input" placeholder="Room ID" required />
            <select id="mr-prio" class="form-input"><option>LOW</option><option selected>MEDIUM</option><option>HIGH</option><option>CRITICAL</option></select>
            <input id="mr-desc" class="form-input" placeholder="Describe issue..." required />
            <button type="submit" class="btn btn-primary">Submit Request</button>
          </form>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Suite</th><th>Priority</th><th>Description</th><th>Expense</th><th>Status</th>${canRepair ? '<th>Action</th>' : ''}</tr></thead>
            <tbody>
              ${reqs.length ? reqs.map(r => `
                <tr>
                  <td>#${r.requestId}</td>
                  <td>${r.room?.propertyName || 'Room #' + r.room?.id}</td>
                  <td><span class="badge ${badgeClass(r.priority)}">${r.priority}</span></td>
                  <td>${r.description}</td>
                  <td>$${r.expenseAmount || 0}</td>
                  <td><span class="badge ${badgeClass(r.maintenanceStatus)}">${r.maintenanceStatus}</span></td>
                  ${canRepair ? `<td style="display:flex; gap:6px;">
                    ${r.maintenanceStatus === 'OPEN' ? `<button class="btn btn-sm btn-secondary mr-upd" data-id="${r.requestId}" data-st="IN_PROGRESS">Accept</button>` : ''}
                    ${r.maintenanceStatus !== 'COMPLETED' ? `<button class="btn btn-sm btn-success mr-upd" data-id="${r.requestId}" data-st="COMPLETED">Complete</button>` : '—'}
                  </td>` : ''}
                </tr>
              `).join('') : `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">No maintenance requests.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('maint-create-form').addEventListener('submit', async e => {
        e.preventDefault();
        await createMaintenanceRequest({
          roomId: Number(document.getElementById('mr-room').value),
          priority: document.getElementById('mr-prio').value,
          description: document.getElementById('mr-desc').value.trim(),
        });
        toast('Maintenance request submitted', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      });
      container.querySelectorAll('.mr-upd').forEach(b => b.addEventListener('click', async () => {
        await updateMaintenanceStatus(b.dataset.id, {
          maintenanceStatus: b.dataset.st,
          repairNotes: 'Completed by engineering team',
          expenseAmount: b.dataset.st === 'COMPLETED' ? 75 : 0,
        });
        toast(`Request marked ${b.dataset.st}`, 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      }));
    } else if (viewId === 'restaurant') {
      const orders = await fetchRestaurantOrders();
      const statuses = ['PENDING', 'PREPARING', 'READY', 'SERVED', 'CANCELLED'];
      container.innerHTML = `
        <div class="card" style="margin-bottom:16px;">
          <h3 style="margin:0 0 10px; font-size:0.95rem;">Create Dining / Room-Service Order</h3>
          <form id="rest-form" class="form-grid">
            <input id="ro-guest" class="form-input" placeholder="Guest Name" required />
            <input id="ro-room" type="number" class="form-input" placeholder="Room ID (optional)" />
            <input id="ro-item" class="form-input" placeholder="Menu Item" required />
            <input id="ro-price" type="number" min="1" step="0.01" class="form-input" placeholder="Price ($)" required />
            <button type="submit" class="btn btn-primary">Create Order</button>
          </form>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Guest</th><th>Room</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              ${orders.length ? orders.map(o => `
                <tr>
                  <td>#${o.orderId}</td>
                  <td>${o.guestName}</td>
                  <td>${o.roomId ? 'Room #' + o.roomId : 'Dining Hall'}</td>
                  <td>${(o.items || []).map(i => `${i.quantity}x ${i.itemName}`).join(', ') || 'Order'}</td>
                  <td>$${o.totalAmount}</td>
                  <td>
                    <select class="form-input ro-sel" data-id="${o.orderId}" ${(o.orderStatus === 'SERVED' || o.orderStatus === 'CANCELLED') ? 'disabled' : ''} style="padding:4px 8px; width:130px;">
                      ${statuses.map(s => `<option value="${s}" ${o.orderStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No orders yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('rest-form').addEventListener('submit', async e => {
        e.preventDefault();
        await createRestaurantOrder({
          guestName: document.getElementById('ro-guest').value.trim(),
          roomId: document.getElementById('ro-room').value || null,
          items: [{ itemName: document.getElementById('ro-item').value.trim(), quantity: 1, unitPrice: Number(document.getElementById('ro-price').value) }],
        });
        toast('Order created', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      });
      container.querySelectorAll('.ro-sel').forEach(s => s.addEventListener('change', async () => {
        await updateRestaurantOrderStatus(s.dataset.id, s.value);
        toast(`Order status: ${s.value}`, 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      }));
    } else if (viewId === 'finance') {
      const [report, payments, invoices] = await Promise.all([
        fetchFinancialReports(),
        fetchPayments(),
        fetchInvoices(),
      ]);
      container.innerHTML = `
        <div class="kpi-grid">
          ${kpi('Daily Revenue', `$${Number(report.dailyRevenue || 0).toLocaleString()}`)}
          ${kpi('Weekly Revenue', `$${Number(report.weeklyRevenue || 0).toLocaleString()}`)}
          ${kpi('Monthly Revenue', `$${Number(report.monthlyRevenue || 0).toLocaleString()}`)}
          ${kpi('Total Refunded', `$${Number(report.totalRefunded || 0).toLocaleString()}`)}
        </div>
        <div class="table-wrap" style="margin-bottom:16px;">
          <table>
            <thead><tr><th>Payment</th><th>Booking</th><th>Amount</th><th>Method</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${payments.slice(0, 25).map(p => `
                <tr>
                  <td>#${p.id}</td>
                  <td>${p.bookingReference || 'BK-' + p.bookingId}</td>
                  <td>$${p.amount}</td>
                  <td>${p.paymentMethod || 'CARD'}</td>
                  <td><span class="badge ${badgeClass(p.status)}">${p.status}</span></td>
                  <td>${p.status === 'COMPLETED' ? `<button class="btn btn-sm btn-danger refund-btn" data-id="${p.id}">Refund</button>` : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Invoice #</th><th>Booking</th><th>Subtotal</th><th>Tax</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              ${invoices.slice(0, 20).map(i => `
                <tr>
                  <td><strong>${i.invoiceNumber}</strong></td>
                  <td>#${i.bookingId}</td>
                  <td>$${i.subtotalAmount}</td>
                  <td>$${i.taxAmount}</td>
                  <td><strong>$${i.totalAmount}</strong></td>
                  <td><span class="badge ${badgeClass(i.invoiceStatus)}">${i.invoiceStatus}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      container.querySelectorAll('.refund-btn').forEach(b => b.addEventListener('click', async () => {
        await refundPayment(b.dataset.id, { reason: 'Authorized refund' });
        toast('Refund processed', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      }));
    } else if (viewId === 'reviews') {
      const reviews = await fetchReviews(1).catch(() => []);
      container.innerHTML = `
        <div class="card" style="margin-bottom:16px;">
          <h3 style="margin:0 0 10px; font-size:0.95rem;">Submit Review or Complaint</h3>
          <form id="rev-form" class="form-grid">
            <input id="rv-room" type="number" min="1" value="1" class="form-input" placeholder="Room ID" required />
            <select id="rv-type" class="form-input"><option value="REVIEW">Review</option><option value="COMPLAINT">Complaint</option></select>
            <select id="rv-rating" class="form-input"><option value="5">5 Stars</option><option value="4">4 Stars</option><option value="3">3 Stars</option><option value="2">2 Stars</option><option value="1">1 Star</option></select>
            <input id="rv-comment" class="form-input" placeholder="Your feedback..." required />
            <button type="submit" class="btn btn-primary">Submit</button>
          </form>
        </div>
        <div class="card-grid">
          ${reviews.map(r => `
            <div class="card">
              <div style="display:flex; justify-content:space-between;">
                <strong>${r.guestName}</strong>
                <span class="badge badge-warning">${r.rating} / 5 ★</span>
              </div>
              <p style="margin:8px 0 0; font-size:0.86rem; color:var(--text-muted);">${r.comment}</p>
            </div>
          `).join('')}
        </div>
      `;
      document.getElementById('rev-form').addEventListener('submit', async e => {
        e.preventDefault();
        await createReview({
          roomId: Number(document.getElementById('rv-room').value),
          guestName: user,
          rating: Number(document.getElementById('rv-rating').value),
          comment: document.getElementById('rv-comment').value.trim(),
        });
        toast('Feedback submitted', 'success');
        renderRoleView(viewId, container, { openBookingModal, toast });
      });
    } else if (viewId === 'concierge') {
      container.innerHTML = `
        <div class="card" style="max-width:680px;">
          <h3 style="margin:0 0 12px;">AI Concierge Suite Advisor</h3>
          <form id="concierge-form" class="form-grid">
            <select id="cc-style" class="form-input"><option value="CELESTIAL">Celestial Observatory</option><option value="OCEANIC">Oceanic Lagoon</option><option value="ALPINE">Alpine Retreat</option></select>
            <input id="cc-guests" type="number" min="1" value="2" class="form-input" />
            <select id="cc-budget" class="form-input"><option value="PREMIUM">Premium</option><option value="ULTRA_LUXURY">Ultra Luxury</option></select>
            <button type="submit" class="btn btn-primary">Generate Itinerary</button>
          </form>
          <div id="cc-result" style="margin-top:14px;"></div>
        </div>
      `;
      document.getElementById('concierge-form').addEventListener('submit', async e => {
        e.preventDefault();
        const res = await getConciergeRecommendation({
          travelStyle: document.getElementById('cc-style').value,
          guestCount: Number(document.getElementById('cc-guests').value),
          budgetPreference: document.getElementById('cc-budget').value,
        });
        document.getElementById('cc-result').innerHTML = `
          <div class="card" style="background:var(--surface-alt);">
            <strong>Recommended: ${res.recommendedSuiteName}</strong> (Match: ${res.confidenceScore}%)
            <p style="font-size:0.85rem; color:var(--text-muted); margin:6px 0;">${res.curatedThreeDayItinerary || ''}</p>
          </div>
        `;
      });
    } else if (viewId === 'audit') {
      const logs = await fetchAuditLogs();
      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Timestamp</th><th>User</th><th>Module</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              ${logs.map(l => `
                <tr>
                  <td>${(l.timestamp || '').replace('T', ' ').substring(0, 19)}</td>
                  <td><strong>${l.username || 'system'}</strong></td>
                  <td>${l.moduleName}</td>
                  <td><code>${l.action}</code></td>
                  <td>${l.details || '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (viewId === 'profile') {
      const prof = await fetchMyProfile();
      container.innerHTML = `
        <div class="card" style="max-width:640px;">
          <h3 style="margin:0 0 12px;">Profile & Account Settings</h3>
          <form id="prof-form" class="form-grid">
            <div class="form-group"><label class="form-label">Full Name</label><input id="pf-name" class="form-input" value="${prof.fullName || ''}" /></div>
            <div class="form-group"><label class="form-label">Email</label><input id="pf-email" type="email" class="form-input" value="${prof.email || ''}" /></div>
            <div class="form-group"><label class="form-label">Phone</label><input id="pf-phone" class="form-input" value="${prof.phone || ''}" /></div>
            <div class="form-group"><label class="form-label">Address</label><input id="pf-addr" class="form-input" value="${prof.address || ''}" /></div>
            <div class="form-group"><label class="form-label">ID / Passport</label><input id="pf-id" class="form-input" value="${prof.identificationNumber || ''}" /></div>
            <div style="display:flex; align-items:flex-end; margin-bottom:12px;"><button type="submit" class="btn btn-primary" style="width:100%;">Save Changes</button></div>
          </form>
        </div>
      `;
      document.getElementById('prof-form').addEventListener('submit', async e => {
        e.preventDefault();
        await updateMyProfile({
          fullName: document.getElementById('pf-name').value.trim(),
          email: document.getElementById('pf-email').value.trim(),
          phone: document.getElementById('pf-phone').value.trim(),
          address: document.getElementById('pf-addr').value.trim(),
          identificationNumber: document.getElementById('pf-id').value.trim(),
        });
        toast('Profile updated', 'success');
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="alert-error">${err.message}</div>`;
  }
}

function renderBookingsTable(bookings, role, compact) {
  if (!bookings.length) return `<div class="state-box">No reservations found.</div>`;
  const isStaff = ['SUPER_ADMIN', 'ADMIN', 'HOTEL_MANAGER', 'RECEPTIONIST'].includes(role);
  return `
    <div class="table-wrap">
      <table>
        <thead><tr><th>ID</th><th>Guest</th><th>Suite</th><th>Dates</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${bookings.slice(0, compact ? 8 : 40).map(b => `
            <tr>
              <td>#${b.id}</td>
              <td>${b.guestName || 'Guest'}</td>
              <td>Suite #${b.roomId}</td>
              <td>${b.checkInDate} &rarr; ${b.checkOutDate}</td>
              <td>${b.totalAmount ? '$' + b.totalAmount : '—'}</td>
              <td><span class="badge ${badgeClass(b.status)}">${b.status}</span></td>
              <td style="display:flex; gap:6px; flex-wrap:wrap;">
                ${isStaff && b.status === 'CONFIRMED' ? `<button class="btn btn-sm btn-primary ci-btn" data-id="${b.id}">Check In</button>` : ''}
                ${isStaff && b.status === 'CHECKED_IN' ? `<button class="btn btn-sm btn-success co-btn" data-id="${b.id}">Check Out</button>` : ''}
                ${role === 'GUEST' && b.status === 'CONFIRMED' ? `<button class="btn btn-sm btn-primary pay-btn" data-id="${b.id}" data-amt="${b.totalAmount || 500}">Pay</button>` : ''}
                ${b.status === 'CONFIRMED' ? `<button class="btn btn-sm btn-danger cx-btn" data-id="${b.id}">Cancel</button>` : ''}
                <button class="btn btn-sm btn-secondary pdf-btn" data-id="${b.id}">Voucher</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function bindBookingActions(container, viewId, { openBookingModal, toast }) {
  container.querySelectorAll('.ci-btn').forEach(b => b.addEventListener('click', async () => {
    await checkInBooking(b.dataset.id);
    toast(`Booking #${b.dataset.id} checked in`, 'success');
    renderRoleView(viewId, container, { openBookingModal, toast });
  }));
  container.querySelectorAll('.co-btn').forEach(b => b.addEventListener('click', async () => {
    await checkOutBooking(b.dataset.id);
    toast(`Booking #${b.dataset.id} checked out & invoice issued`, 'success');
    renderRoleView(viewId, container, { openBookingModal, toast });
  }));
  container.querySelectorAll('.cx-btn').forEach(b => b.addEventListener('click', async () => {
    await cancelBooking(b.dataset.id);
    toast(`Booking #${b.dataset.id} cancelled`, 'success');
    renderRoleView(viewId, container, { openBookingModal, toast });
  }));
  container.querySelectorAll('.pay-btn').forEach(b => b.addEventListener('click', async () => {
    await processPayment({ bookingId: Number(b.dataset.id), amount: Number(b.dataset.amt), paymentMethod: 'CARD' });
    toast('Payment processed', 'success');
    renderRoleView(viewId, container, { openBookingModal, toast });
  }));
  container.querySelectorAll('.pdf-btn').forEach(b => b.addEventListener('click', () => downloadVoucherPdf(b.dataset.id)));
}
