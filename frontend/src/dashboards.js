import {
  isAuthenticated,
  getCurrentUser,
  getCurrentRole,
  getCurrentPermissions,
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
  downloadVoucherPdf,
} from './services/api.js';

const ROLES_LIST = [
  'SUPER_ADMIN',
  'HOTEL_MANAGER',
  'RECEPTIONIST',
  'GUEST',
  'HOUSEKEEPING_STAFF',
  'ACCOUNTANT',
  'RESTAURANT_STAFF',
  'MAINTENANCE_STAFF',
];

const ROLE_META = {
  SUPER_ADMIN: { label: 'Super Admin', color: '#f43f5e', icon: '👑', desc: 'Full system governance, user/role administration & audit trail' },
  ADMIN: { label: 'Administrator', color: '#f43f5e', icon: '👑', desc: 'Full system governance, user/role administration & audit trail' },
  HOTEL_MANAGER: { label: 'Hotel Manager', color: '#f59e0b', icon: '🏨', desc: 'Occupancy, pricing, reservations, complaints & staff oversight' },
  RECEPTIONIST: { label: 'Receptionist', color: '#38bdf8', icon: '🛎️', desc: 'Guest registration, arrivals/departures, check-in/out & room allocation' },
  GUEST: { label: 'Valued Guest', color: '#34d399', icon: '🌟', desc: 'Reservations, payments, invoices & personal profile' },
  HOUSEKEEPING_STAFF: { label: 'Housekeeping Staff', color: '#a78bfa', icon: '🧹', desc: 'Assigned rooms, cleaning schedule & room status updates' },
  ACCOUNTANT: { label: 'Accountant', color: '#10b981', icon: '📊', desc: 'Financial ledger, invoices, refunds & daily/weekly/monthly reports' },
  RESTAURANT_STAFF: { label: 'Restaurant Staff', color: '#fb923c', icon: '🍽️', desc: 'Kitchen & room-service orders, billing & status tracking' },
  MAINTENANCE_STAFF: { label: 'Maintenance Staff', color: '#eab308', icon: '🔧', desc: 'Repair requests, facility fixes & maintenance expense logging' },
};

let activeTab = 'overview';

export function initRoleDashboard() {
  const container = document.getElementById('role-dashboard-section');
  const toggleBtn = document.getElementById('btn-open-role-hub');
  if (!container) return;

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      container.classList.toggle('hidden');
      if (!container.classList.contains('hidden')) {
        renderRoleDashboard();
        container.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  renderRoleDashboard();
}

export async function renderRoleDashboard() {
  const container = document.getElementById('role-dashboard-section');
  const toggleBtn = document.getElementById('btn-open-role-hub');
  const roleBadge = document.getElementById('nav-role-badge');
  if (!container) return;

  if (!isAuthenticated()) {
    container.classList.add('hidden');
    if (toggleBtn) toggleBtn.classList.add('hidden');
    if (roleBadge) roleBadge.textContent = '';
    return;
  }

  const role = getCurrentRole().toUpperCase();
  const user = getCurrentUser();
  const meta = ROLE_META[role] || ROLE_META.GUEST;

  if (toggleBtn) {
    toggleBtn.classList.remove('hidden');
    toggleBtn.innerHTML = `${meta.icon} ${meta.label} Hub`;
  }
  if (roleBadge) {
    roleBadge.textContent = meta.label;
    roleBadge.style.borderColor = meta.color;
    roleBadge.style.color = meta.color;
  }

  container.classList.remove('hidden');

  const tabs = getTabsForRole(role);
  if (!tabs.some(t => t.id === activeTab)) {
    activeTab = tabs[0].id;
  }

  container.innerHTML = `
    <div style="background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 20px; margin-bottom: 28px; box-shadow: 0 12px 32px rgba(0,0,0,0.35);">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 14px; margin-bottom: 16px;">
        <div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 1.4rem;">${meta.icon}</span>
            <h2 style="margin: 0; font-size: 1.25rem; color: #f8fafc;">${meta.label} Workspace</h2>
            <span style="font-size: 0.72rem; padding: 3px 10px; border-radius: 999px; background: rgba(255,255,255,0.07); color: ${meta.color}; border: 1px solid ${meta.color}; font-weight: 600;">${role}</span>
          </div>
          <p style="margin: 4px 0 0; font-size: 0.84rem; color: #94a3b8;">Signed in as <strong>${user}</strong> &bull; ${meta.desc}</p>
        </div>
        <div id="role-tabs-bar" style="display: flex; flex-wrap: wrap; gap: 8px;">
          ${tabs.map(t => `
            <button class="btn btn-sm ${t.id === activeTab ? 'btn-primary' : 'btn-secondary'} role-tab-btn" data-tab="${t.id}">
              ${t.label}
            </button>
          `).join('')}
        </div>
      </div>
      <div id="role-dashboard-body">
        <div style="padding: 24px; text-align: center; color: #94a3b8;">Loading authorized workspace data...</div>
      </div>
    </div>
  `;

  container.querySelectorAll('.role-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      renderRoleDashboard();
    });
  });

  const bodyEl = document.getElementById('role-dashboard-body');
  try {
    await renderTabContent(role, activeTab, bodyEl);
  } catch (err) {
    bodyEl.innerHTML = `<div style="padding: 16px; border-radius: 10px; background: rgba(244,63,94,0.12); border: 1px solid rgba(244,63,94,0.35); color: #fda4af;">⚠️ ${err.message}</div>`;
  }
}

function getTabsForRole(role) {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return [
        { id: 'overview', label: '📈 Admin Overview' },
        { id: 'users', label: '👥 Users & Roles' },
        { id: 'bookings', label: '📅 Reservations' },
        { id: 'rooms', label: '🛏️ Rooms & Pricing' },
        { id: 'finance', label: '💰 Finance & Invoices' },
        { id: 'operations', label: '⚙️ HK / Maint / Dining' },
        { id: 'audit', label: '🛡️ Audit Logs' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    case 'HOTEL_MANAGER':
      return [
        { id: 'overview', label: '📊 Manager Analytics' },
        { id: 'bookings', label: '📅 Reservations & Check-In' },
        { id: 'rooms', label: '🛏️ Rooms & Pricing' },
        { id: 'finance', label: '💰 Financial Reports' },
        { id: 'operations', label: '⚙️ Staff Operations' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    case 'RECEPTIONIST':
      return [
        { id: 'bookings', label: '🛎️ Arrivals, Check-In & Out' },
        { id: 'register_guest', label: '➕ Register Guest' },
        { id: 'rooms', label: '🛏️ Room Availability' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    case 'HOUSEKEEPING_STAFF':
      return [
        { id: 'housekeeping', label: '🧹 My Cleaning Tasks' },
        { id: 'report_damage', label: '⚠️ Report Damage' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    case 'ACCOUNTANT':
      return [
        { id: 'finance', label: '📊 Reports & Transactions' },
        { id: 'invoices', label: '🧾 Invoices & Receipts' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    case 'RESTAURANT_STAFF':
      return [
        { id: 'restaurant', label: '🍽️ Kitchen & Room Orders' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    case 'MAINTENANCE_STAFF':
      return [
        { id: 'maintenance', label: '🔧 Repair Requests' },
        { id: 'profile', label: '👤 My Profile' },
      ];
    default: // GUEST
      return [
        { id: 'guest_overview', label: '🌟 My Bookings & Invoices' },
        { id: 'profile', label: '👤 Profile & ID Settings' },
      ];
  }
}

async function renderTabContent(role, tab, el) {
  if (tab === 'overview') {
    const [bookings, rooms, report] = await Promise.all([
      fetchAllBookings().catch(() => []),
      fetchRooms().catch(() => []),
      fetchFinancialReports().catch(() => ({ totalRevenue: 0, dailyRevenue: 0, totalInvoices: 0 })),
    ]);
    let usersCount = '—';
    if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
      const users = await fetchAdminUsers().catch(() => []);
      usersCount = users.length;
    }
    const checkedIn = bookings.filter(b => b.status === 'CHECKED_IN').length;
    const confirmed = bookings.filter(b => b.status === 'CONFIRMED').length;
    el.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px;">
        ${kpiCard('Total Revenue', `$${Number(report.totalRevenue || 0).toLocaleString()}`, '#34d399')}
        ${kpiCard('Active / Confirmed', `${confirmed} Conf / ${checkedIn} In`, '#38bdf8')}
        ${kpiCard('Total Suites', rooms.length, '#f59e0b')}
        ${kpiCard(role === 'SUPER_ADMIN' || role === 'ADMIN' ? 'Registered Users' : 'Daily Revenue',
          role === 'SUPER_ADMIN' || role === 'ADMIN' ? usersCount : `$${Number(report.dailyRevenue || 0).toLocaleString()}`, '#a78bfa')}
      </div>
    `;
  } else if (tab === 'users') {
    const users = await fetchAdminUsers();
    el.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
        <h3 style="margin: 0; font-size: 1rem;">User Accounts & Role Assignment (${users.length})</h3>
        <form id="admin-create-user-form" style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <input id="new-u-username" class="form-input" placeholder="Username" required style="width: 120px; padding: 6px 10px; font-size: 0.82rem;" />
          <input id="new-u-fullname" class="form-input" placeholder="Full Name" required style="width: 140px; padding: 6px 10px; font-size: 0.82rem;" />
          <input id="new-u-email" class="form-input" placeholder="Email" required style="width: 160px; padding: 6px 10px; font-size: 0.82rem;" />
          <input id="new-u-pass" type="password" class="form-input" placeholder="Password" value="Staff@123" required style="width: 110px; padding: 6px 10px; font-size: 0.82rem;" />
          <select id="new-u-role" class="form-input" style="width: 150px; padding: 6px 8px; font-size: 0.82rem;">
            ${ROLES_LIST.map(r => `<option value="${r}">${r}</option>`).join('')}
          </select>
          <button type="submit" class="btn btn-primary btn-sm">+ Create User</button>
        </form>
      </div>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.84rem;">
          <thead>
            <tr style="text-align: left; border-bottom: 1px solid rgba(255,255,255,0.1); color: #94a3b8;">
              <th style="padding: 8px;">ID</th><th>Username</th><th>Full Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${users.map(u => `
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 8px;">#${u.id}</td>
                <td><strong>${u.username}</strong></td>
                <td>${u.fullName || '—'}</td>
                <td>${u.email || '—'}</td>
                <td>
                  <select class="form-input role-assign-select" data-uid="${u.id}" style="padding: 4px 8px; font-size: 0.78rem; width: 155px;">
                    ${ROLES_LIST.map(r => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${r}</option>`).join('')}
                  </select>
                </td>
                <td><span style="color: ${u.accountStatus === 'ACTIVE' ? '#34d399' : '#f43f5e'}; font-weight: 600;">${u.accountStatus}</span></td>
                <td>
                  <button class="btn btn-secondary btn-sm toggle-status-btn" data-uid="${u.id}" data-next="${u.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'}">
                    ${u.accountStatus === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    document.getElementById('admin-create-user-form').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await createAdminUser({
          username: document.getElementById('new-u-username').value,
          fullName: document.getElementById('new-u-fullname').value,
          email: document.getElementById('new-u-email').value,
          password: document.getElementById('new-u-pass').value,
          role: document.getElementById('new-u-role').value,
        });
        renderRoleDashboard();
      } catch (err) { alert(err.message); }
    });
    el.querySelectorAll('.role-assign-select').forEach(sel => {
      sel.addEventListener('change', async () => {
        try { await assignUserRole(sel.dataset.uid, sel.value); renderRoleDashboard(); } catch (err) { alert(err.message); }
      });
    });
    el.querySelectorAll('.toggle-status-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await updateUserStatus(btn.dataset.uid, btn.dataset.next); renderRoleDashboard(); } catch (err) { alert(err.message); }
      });
    });
  } else if (tab === 'bookings') {
    const bookings = await fetchAllBookings();
    el.innerHTML = `
      <h3 style="margin: 0 0 12px; font-size: 1rem;">Reservations, Check-In & Check-Out (${bookings.length})</h3>
      <div style="overflow-x: auto; max-height: 360px; overflow-y: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.83rem;">
          <thead>
            <tr style="text-align: left; border-bottom: 1px solid rgba(255,255,255,0.1); color: #94a3b8;">
              <th style="padding: 8px;">ID</th><th>Guest</th><th>Room</th><th>Dates</th><th>Total</th><th>Status</th><th>Workflow Action</th>
            </tr>
          </thead>
          <tbody>
            ${bookings.slice(0, 30).map(b => `
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 8px;">#${b.id}</td>
                <td>${b.guestName || 'Guest'}</td>
                <td>Suite #${b.roomId}</td>
                <td>${b.checkInDate} &rarr; ${b.checkOutDate}</td>
                <td>${b.totalAmount ? '$' + b.totalAmount : '—'}</td>
                <td><strong>${b.status}</strong></td>
                <td style="display: flex; gap: 6px; padding: 6px 0;">
                  ${b.status === 'CONFIRMED' ? `<button class="btn btn-primary btn-sm checkin-btn" data-id="${b.id}">Check In</button>` : ''}
                  ${b.status === 'CHECKED_IN' ? `<button class="btn btn-amber btn-sm checkout-btn" data-id="${b.id}">Check Out</button>` : ''}
                  ${b.status === 'CONFIRMED' ? `<button class="btn btn-secondary btn-sm cancel-bk-btn" data-id="${b.id}">Cancel</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    el.querySelectorAll('.checkin-btn').forEach(btn => btn.addEventListener('click', async () => {
      try { await checkInBooking(btn.dataset.id); renderRoleDashboard(); } catch (e) { alert(e.message); }
    }));
    el.querySelectorAll('.checkout-btn').forEach(btn => btn.addEventListener('click', async () => {
      try { await checkOutBooking(btn.dataset.id); renderRoleDashboard(); } catch (e) { alert(e.message); }
    }));
    el.querySelectorAll('.cancel-bk-btn').forEach(btn => btn.addEventListener('click', async () => {
      try { await cancelBooking(btn.dataset.id); renderRoleDashboard(); } catch (e) { alert(e.message); }
    }));
  } else if (tab === 'register_guest') {
    el.innerHTML = `
      <h3 style="margin: 0 0 12px; font-size: 1rem;">Register Walk-In / New Guest</h3>
      <form id="rec-reg-guest-form" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; max-width: 720px;">
        <input id="rg-username" class="form-input" placeholder="Username" required />
        <input id="rg-fullname" class="form-input" placeholder="Full Name" required />
        <input id="rg-email" class="form-input" placeholder="Email" required />
        <input id="rg-phone" class="form-input" placeholder="Phone" />
        <input id="rg-idnum" class="form-input" placeholder="Passport / ID Number" />
        <button type="submit" class="btn btn-primary">Register Guest Account</button>
      </form>
      <div id="rg-status" style="margin-top: 10px; font-size: 0.85rem;"></div>
    `;
    document.getElementById('rec-reg-guest-form').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await createAdminUser({
          username: document.getElementById('rg-username').value,
          fullName: document.getElementById('rg-fullname').value,
          email: document.getElementById('rg-email').value,
          phone: document.getElementById('rg-phone').value,
          identificationNumber: document.getElementById('rg-idnum').value,
          role: 'GUEST',
        });
        document.getElementById('rg-status').innerHTML = '<span style="color:#34d399;">✓ Guest registered successfully!</span>';
      } catch (err) {
        document.getElementById('rg-status').innerHTML = `<span style="color:#f43f5e;">${err.message}</span>`;
      }
    });
  } else if (tab === 'rooms') {
    const rooms = await fetchRooms();
    const canEdit = role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'HOTEL_MANAGER';
    el.innerHTML = `
      <h3 style="margin: 0 0 12px; font-size: 1rem;">Room Inventory & Status (${rooms.length} Suites)</h3>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.84rem;">
          <thead>
            <tr style="text-align: left; border-bottom: 1px solid rgba(255,255,255,0.1); color: #94a3b8;">
              <th style="padding: 8px;">Room #</th><th>Property</th><th>Type</th><th>Rate/Night</th><th>Status</th>${canEdit ? '<th>Update Price</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${rooms.map(r => `
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 8px;">${r.roomNumber || r.id}</td>
                <td><strong>${r.propertyName}</strong></td>
                <td>${r.roomType}</td>
                <td>$${r.nightlyRate}</td>
                <td><span style="color: ${r.available ? '#34d399' : '#f59e0b'};">${r.roomStatus || (r.available ? 'AVAILABLE' : 'OCCUPIED')}</span></td>
                ${canEdit ? `<td>
                  <div style="display:flex; gap:6px;">
                    <input type="number" class="form-input room-rate-in" data-id="${r.id}" value="${r.nightlyRate}" style="width:90px; padding:4px 8px; font-size:0.8rem;" />
                    <button class="btn btn-secondary btn-sm save-rate-btn" data-id="${r.id}">Save</button>
                  </div>
                </td>` : ''}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    if (canEdit) {
      el.querySelectorAll('.save-rate-btn').forEach(btn => btn.addEventListener('click', async () => {
        const input = el.querySelector(`.room-rate-in[data-id="${btn.dataset.id}"]`);
        try { await updateRoomDetails(btn.dataset.id, { nightlyRate: Number(input.value) }); renderRoleDashboard(); }
        catch (e) { alert(e.message); }
      }));
    }
  } else if (tab === 'housekeeping' || tab === 'operations') {
    const tasks = await fetchHousekeepingTasks().catch(() => []);
    const hkStatuses = ['DIRTY', 'CLEANING', 'CLEAN', 'INSPECTED', 'MAINTENANCE'];
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 style="margin:0; font-size:1rem;">Housekeeping Schedule & Room Turnover (${tasks.length})</h3>
        ${role !== 'HOUSEKEEPING_STAFF' ? `<button id="btn-new-hk-task" class="btn btn-primary btn-sm">+ Assign Cleaning (Suite #1)</button>` : ''}
      </div>
      <div style="overflow-x: auto;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.83rem;">
          <thead>
            <tr style="text-align: left; border-bottom: 1px solid rgba(255,255,255,0.1); color: #94a3b8;">
              <th style="padding: 8px;">Task</th><th>Room</th><th>Staff</th><th>Notes</th><th>Status</th><th>Update</th>
            </tr>
          </thead>
          <tbody>
            ${tasks.map(t => `
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                <td style="padding: 8px;">#${t.taskId}</td>
                <td>${t.room?.propertyName || 'Room #' + t.room?.id}</td>
                <td>${t.assignedStaffName || 'Unassigned'}</td>
                <td>${t.notes || '—'}</td>
                <td><strong>${t.taskStatus}</strong></td>
                <td>
                  <select class="form-input hk-status-sel" data-id="${t.taskId}" style="padding:4px 8px; font-size:0.78rem; width:130px;">
                    ${hkStatuses.map(s => `<option value="${s}" ${t.taskStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    const newBtn = document.getElementById('btn-new-hk-task');
    if (newBtn) {
      newBtn.addEventListener('click', async () => {
        await assignHousekeepingTask({ roomId: 1, taskStatus: 'DIRTY', notes: 'Scheduled deep clean' });
        renderRoleDashboard();
      });
    }
    el.querySelectorAll('.hk-status-sel').forEach(sel => sel.addEventListener('change', async () => {
      try { await updateHousekeepingStatus(sel.dataset.id, sel.value); renderRoleDashboard(); } catch (e) { alert(e.message); }
    }));
  } else if (tab === 'report_damage') {
    el.innerHTML = `
      <h3 style="margin:0 0 12px; font-size:1rem;">Report Damaged Facility / Maintenance Issue</h3>
      <form id="hk-damage-form" style="display:flex; flex-wrap:wrap; gap:10px; max-width:650px;">
        <input id="dmg-room-id" type="number" class="form-input" placeholder="Room ID (1-6)" value="1" style="width:120px;" required />
        <select id="dmg-priority" class="form-input" style="width:140px;">
          <option value="LOW">LOW</option><option value="MEDIUM" selected>MEDIUM</option><option value="HIGH">HIGH</option><option value="CRITICAL">CRITICAL</option>
        </select>
        <input id="dmg-desc" class="form-input" placeholder="Describe damaged facility..." style="flex:1; min-width:220px;" required />
        <button type="submit" class="btn btn-amber">Submit Report</button>
      </form>
      <div id="dmg-msg" style="margin-top:8px; font-size:0.85rem;"></div>
    `;
    document.getElementById('hk-damage-form').addEventListener('submit', async e => {
      e.preventDefault();
      await createMaintenanceRequest({
        roomId: Number(document.getElementById('dmg-room-id').value),
        priority: document.getElementById('dmg-priority').value,
        description: document.getElementById('dmg-desc').value,
      });
      document.getElementById('dmg-msg').innerHTML = '<span style="color:#34d399;">✓ Maintenance request logged!</span>';
    });
  } else if (tab === 'maintenance') {
    const reqs = await fetchMaintenanceRequests();
    el.innerHTML = `
      <h3 style="margin:0 0 12px; font-size:1rem;">Maintenance Requests (${reqs.length})</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:0.83rem;">
          <thead>
            <tr style="text-align:left; border-bottom:1px solid rgba(255,255,255,0.1); color:#94a3b8;">
              <th style="padding:8px;">ID</th><th>Room</th><th>Priority</th><th>Description</th><th>Expense ($)</th><th>Status</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${reqs.map(r => `
              <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                <td style="padding:8px;">#${r.requestId}</td>
                <td>${r.room?.propertyName || 'Room #' + r.room?.id}</td>
                <td><span style="color:${r.priority === 'CRITICAL' ? '#f43f5e' : '#f59e0b'}; font-weight:600;">${r.priority}</span></td>
                <td>${r.description}</td>
                <td>$${r.expenseAmount || 0}</td>
                <td><strong>${r.maintenanceStatus}</strong></td>
                <td style="display:flex; gap:6px; padding:6px 0;">
                  ${r.maintenanceStatus === 'OPEN' ? `<button class="btn btn-secondary btn-sm maint-upd" data-id="${r.requestId}" data-st="IN_PROGRESS">Accept</button>` : ''}
                  ${r.maintenanceStatus !== 'COMPLETED' ? `<button class="btn btn-primary btn-sm maint-upd" data-id="${r.requestId}" data-st="COMPLETED">Complete</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    el.querySelectorAll('.maint-upd').forEach(btn => btn.addEventListener('click', async () => {
      const expense = btn.dataset.st === 'COMPLETED' ? 125.00 : 0;
      await updateMaintenanceStatus(btn.dataset.id, {
        maintenanceStatus: btn.dataset.st,
        repairNotes: 'Repaired and verified by engineering',
        expenseAmount: expense,
      });
      renderRoleDashboard();
    }));
  } else if (tab === 'restaurant') {
    const orders = await fetchRestaurantOrders();
    const statuses = ['PENDING', 'PREPARING', 'READY', 'SERVED', 'CANCELLED'];
    el.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
        <h3 style="margin:0; font-size:1rem;">Restaurant & In-Room Dining Orders (${orders.length})</h3>
        <form id="rest-new-form" style="display:flex; gap:8px; flex-wrap:wrap;">
          <input id="ro-guest" class="form-input" placeholder="Guest Name" value="Rahul Kumar" style="width:130px; padding:5px 8px; font-size:0.82rem;" required />
          <input id="ro-room" type="number" class="form-input" placeholder="Room ID" value="1" style="width:85px; padding:5px 8px; font-size:0.82rem;" />
          <input id="ro-item" class="form-input" placeholder="Dish Name" value="Truffle Risotto & Champagne" style="width:190px; padding:5px 8px; font-size:0.82rem;" required />
          <input id="ro-price" type="number" class="form-input" value="145" style="width:80px; padding:5px 8px; font-size:0.82rem;" required />
          <button type="submit" class="btn btn-primary btn-sm">+ New Order</button>
        </form>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:0.83rem;">
          <thead>
            <tr style="text-align:left; border-bottom:1px solid rgba(255,255,255,0.1); color:#94a3b8;">
              <th style="padding:8px;">Order</th><th>Guest</th><th>Room</th><th>Items</th><th>Total</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${orders.map(o => `
              <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                <td style="padding:8px;">#${o.orderId}</td>
                <td>${o.guestName}</td>
                <td>${o.roomId ? 'Suite #' + o.roomId : 'Walk-in'}</td>
                <td>${(o.items || []).map(i => `${i.quantity}x ${i.itemName}`).join(', ') || 'Custom Order'}</td>
                <td>$${o.totalAmount}</td>
                <td>
                  <select class="form-input rest-st-sel" data-id="${o.orderId}" ${o.orderStatus === 'SERVED' || o.orderStatus === 'CANCELLED' ? 'disabled' : ''} style="padding:4px 8px; font-size:0.78rem; width:125px;">
                    ${statuses.map(s => `<option value="${s}" ${o.orderStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    document.getElementById('rest-new-form').addEventListener('submit', async e => {
      e.preventDefault();
      await createRestaurantOrder({
        guestName: document.getElementById('ro-guest').value,
        roomId: document.getElementById('ro-room').value || null,
        items: [{ itemName: document.getElementById('ro-item').value, quantity: 1, unitPrice: Number(document.getElementById('ro-price').value) }],
      });
      renderRoleDashboard();
    });
    el.querySelectorAll('.rest-st-sel').forEach(sel => sel.addEventListener('change', async () => {
      try { await updateRestaurantOrderStatus(sel.dataset.id, sel.value); renderRoleDashboard(); } catch (e) { alert(e.message); }
    }));
  } else if (tab === 'finance' || tab === 'invoices') {
    const [report, payments, invoices] = await Promise.all([
      fetchFinancialReports().catch(() => ({ totalRevenue: 0, dailyRevenue: 0, weeklyRevenue: 0, monthlyRevenue: 0, totalRefunded: 0 })),
      fetchPayments().catch(() => []),
      fetchInvoices().catch(() => []),
    ]);
    el.innerHTML = `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; margin-bottom:16px;">
        ${kpiCard('Daily Revenue', `$${Number(report.dailyRevenue || 0).toLocaleString()}`, '#34d399')}
        ${kpiCard('Weekly Revenue', `$${Number(report.weeklyRevenue || 0).toLocaleString()}`, '#38bdf8')}
        ${kpiCard('Monthly Revenue', `$${Number(report.monthlyRevenue || 0).toLocaleString()}`, '#f59e0b')}
        ${kpiCard('Total Refunded', `$${Number(report.totalRefunded || 0).toLocaleString()}`, '#f43f5e')}
      </div>
      <h3 style="margin:0 0 8px; font-size:0.95rem;">Invoices (${invoices.length}) & Payment Ledger (${payments.length})</h3>
      <div style="overflow-x:auto; max-height:280px; overflow-y:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:0.82rem;">
          <thead>
            <tr style="text-align:left; border-bottom:1px solid rgba(255,255,255,0.1); color:#94a3b8;">
              <th style="padding:6px;">Payment ID</th><th>Booking Ref</th><th>Amount</th><th>Method</th><th>Status</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${payments.slice(0, 20).map(p => `
              <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                <td style="padding:6px;">#${p.id}</td>
                <td>${p.bookingReference || 'BK-' + p.bookingId}</td>
                <td>$${p.amount}</td>
                <td>${p.paymentMethod || 'CARD'}</td>
                <td><strong>${p.status}</strong></td>
                <td>
                  ${p.status === 'COMPLETED' ? `<button class="btn btn-secondary btn-sm refund-btn" data-id="${p.id}">Refund</button>` : '—'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    el.querySelectorAll('.refund-btn').forEach(btn => btn.addEventListener('click', async () => {
      try { await refundPayment(btn.dataset.id, { reason: 'Accountant approved refund' }); renderRoleDashboard(); } catch (e) { alert(e.message); }
    }));
  } else if (tab === 'audit') {
    const logs = await fetchAuditLogs();
    el.innerHTML = `
      <h3 style="margin:0 0 10px; font-size:1rem;">System Security & Audit Trail (Latest ${logs.length})</h3>
      <div style="overflow-x:auto; max-height:320px; overflow-y:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:0.81rem;">
          <thead>
            <tr style="text-align:left; border-bottom:1px solid rgba(255,255,255,0.1); color:#94a3b8;">
              <th style="padding:6px;">Time</th><th>User</th><th>Module</th><th>Action</th><th>Details</th>
            </tr>
          </thead>
          <tbody>
            ${logs.map(l => `
              <tr style="border-bottom:1px solid rgba(255,255,255,0.05);">
                <td style="padding:6px;">${(l.timestamp || '').replace('T', ' ').substring(0, 19)}</td>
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
  } else if (tab === 'guest_overview') {
    const bookings = await getUserBookings(getCurrentUser()).catch(() => []);
    el.innerHTML = `
      <h3 style="margin:0 0 12px; font-size:1rem;">My Stays, Payments & Invoices (${bookings.length})</h3>
      <div style="display:grid; gap:10px;">
        ${bookings.length === 0 ? '<p style="color:#94a3b8;">No bookings yet. Browse suites below to make your first reservation!</p>' :
          bookings.map(b => `
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:12px; border-radius:10px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08);">
              <div>
                <strong>Booking #${b.id}</strong> &bull; Suite #${b.roomId} &bull; ${b.checkInDate} to ${b.checkOutDate}
                <div style="font-size:0.8rem; color:#94a3b8;">Status: <strong>${b.status}</strong> &bull; Total: ${b.totalAmount ? '$' + b.totalAmount : 'Standard Rate'}</div>
              </div>
              <div style="display:flex; gap:8px;">
                <button class="btn btn-secondary btn-sm dl-inv-btn" data-id="${b.id}">📄 Download Voucher/Invoice</button>
                ${b.status === 'CONFIRMED' ? `<button class="btn btn-amber btn-sm pay-now-btn" data-id="${b.id}" data-amt="${b.totalAmount || 500}">💳 Pay Now</button>` : ''}
              </div>
            </div>
          `).join('')}
      </div>
    `;
    el.querySelectorAll('.dl-inv-btn').forEach(btn => btn.addEventListener('click', () => downloadVoucherPdf(btn.dataset.id)));
    el.querySelectorAll('.pay-now-btn').forEach(btn => btn.addEventListener('click', async () => {
      try {
        await processPayment({ bookingId: Number(btn.dataset.id), amount: Number(btn.dataset.amt), paymentMethod: 'CARD' });
        alert('Payment verified and recorded!');
        renderRoleDashboard();
      } catch (e) { alert(e.message); }
    }));
  } else if (tab === 'profile') {
    const prof = await fetchMyProfile();
    el.innerHTML = `
      <h3 style="margin:0 0 12px; font-size:1rem;">My Account & Profile Settings</h3>
      <form id="my-profile-form" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:10px; max-width:720px;">
        <div><label class="form-label">Full Name</label><input id="pf-fullname" class="form-input" value="${prof.fullName || ''}" /></div>
        <div><label class="form-label">Email</label><input id="pf-email" class="form-input" value="${prof.email || ''}" /></div>
        <div><label class="form-label">Phone</label><input id="pf-phone" class="form-input" value="${prof.phone || ''}" /></div>
        <div><label class="form-label">Address</label><input id="pf-address" class="form-input" value="${prof.address || ''}" /></div>
        <div><label class="form-label">ID Number</label><input id="pf-idnum" class="form-input" value="${prof.identificationNumber || ''}" /></div>
        <div style="display:flex; align-items:flex-end;"><button type="submit" class="btn btn-primary">Save Profile</button></div>
      </form>
      <div id="pf-msg" style="margin-top:10px; font-size:0.84rem;"></div>
    `;
    document.getElementById('my-profile-form').addEventListener('submit', async e => {
      e.preventDefault();
      await updateMyProfile({
        fullName: document.getElementById('pf-fullname').value,
        email: document.getElementById('pf-email').value,
        phone: document.getElementById('pf-phone').value,
        address: document.getElementById('pf-address').value,
        identificationNumber: document.getElementById('pf-idnum').value,
      });
      document.getElementById('pf-msg').innerHTML = '<span style="color:#34d399;">✓ Profile saved!</span>';
    });
  }
}

function kpiCard(label, value, color) {
  return `
    <div style="padding: 14px; border-radius: 12px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08);">
      <div style="font-size: 0.76rem; color: #94a3b8; text-transform: uppercase;">${label}</div>
      <div style="font-size: 1.4rem; font-weight: 700; color: ${color}; margin-top: 4px;">${value}</div>
    </div>
  `;
}
