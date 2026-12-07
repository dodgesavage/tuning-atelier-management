const requestsGrid = document.getElementById('requestsGrid');
const adminOffersGrid = document.getElementById('adminOffersGrid');
const offerForm = document.getElementById('offerForm');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const adminErrorBox = document.getElementById('adminErrorBox');
const adminInfoBox = document.getElementById('adminInfoBox');
const btnRefresh = document.getElementById('btnRefresh');

let loadedRequests = [];
let loadedOffers = [];
let editingRequestId = null;

function showAdminAlert(type, message) {
  adminErrorBox.classList.add('hidden');
  adminInfoBox.classList.add('hidden');
  if (!message) return;

  const box = type === 'error' ? adminErrorBox : adminInfoBox;
  box.textContent = message;
  box.classList.remove('hidden');
}

function appendCard(container, html) {
  const card = document.createElement('div');
  card.className = 'order-card';
  card.innerHTML = html;
  container.appendChild(card);
}

// === СТАТУС БОКСІВ (1–3) ===
function renderBoxesStatus() {
  let bar = document.getElementById('boxesStatusBar');
  if (!bar) {
    bar = document.createElement('section');
    bar.id = 'boxesStatusBar';
    bar.className = 'panel-card';
    requestsGrid.parentNode.insertBefore(bar, requestsGrid);
  }

  const boxes = [1, 2, 3].map(num => {
    const busyCar = loadedRequests.find(r => r.status === 'in_progress' && Number(r.boxNumber) === num);
    return busyCar
      ? `<span class="badge badge-pending">Бокс №${num}: Зайнятий (${busyCar.carModel})</span>`
      : `<span class="badge badge-completed">Бокс №${num}: Вільний</span>`;
  }).join(' ');

  bar.innerHTML = `<strong>Стан робочих боксів:</strong> <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">${boxes}</div>`;
}

// === ЗАЯВКИ (REQUESTS) ===
function renderRequests(data) {
  renderBoxesStatus();
  requestsGrid.innerHTML = '';

  if (!data.length) {
    requestsGrid.innerHTML = '<p style="color:#6b7280;grid-column:1/-1;">Заявок за вказаними критеріями не знайдено.</p>';
    return;
  }

  data.forEach(req => {
    const ctx = new window.RequestStateContext(req.status);

    if (String(editingRequestId) === String(req.id)) {
      appendCard(requestsGrid, `
        <div class="card-header">
          <input type="text" id="edit-model-${req.id}" value="${req.carModel}" style="width:70%;padding:6px;">
          ${ctx.getBadgeHtml()}
        </div>
        <div class="card-body" style="display:flex;flex-direction:column;gap:8px;">
          <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
          <input type="tel" id="edit-phone-${req.id}" value="${req.clientPhone || ''}" maxlength="10" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,10)" style="padding:6px;">
          <input type="text" id="edit-service-${req.id}" value="${req.serviceTitle}" style="padding:6px;">
          <input type="text" id="edit-price-${req.id}" value="${req.price}" oninput="this.value=this.value.replace(/\\D/g,'')" style="padding:6px;">
          <div style="display:flex;gap:8px;margin-top:6px;">
            <button type="button" class="btn btn-primary" style="flex:1;padding:8px;" onclick="handleSaveEdit('${req.id}')">Зберегти</button>
            <button type="button" class="btn btn-secondary" style="padding:8px;" onclick="handleCancelEdit()">Скасувати</button>
          </div>
        </div>
      `);
      return;
    }

    const nextStatus = ctx.getNextStatus();
    const actionText = ctx.getActionText();
    const boxSelect = req.status === 'pending'
      ? `<div style="margin-top:10px;"><label>Бокс: <select id="box-${req.id}"><option value="1">№1</option><option value="2">№2</option><option value="3">№3</option></select></label></div>`
      : '';
    const actionBtn = nextStatus
      ? `<button type="button" class="btn btn-primary" style="flex:1;padding:8px;font-size:13px;" onclick="handleAdvanceStatus('${req.id}','${nextStatus}')">${actionText}</button>`
      : `<span style="font-size:13px;color:#059669;font-weight:600;">✓ Закрито</span>`;
    const boxText = req.boxNumber
      ? (req.status === 'completed' ? `№${req.boxNumber} (звільнено)` : `№${req.boxNumber}`)
      : 'Не призначено';

    appendCard(requestsGrid, `
      <div class="card-header"><h3 class="car-title">${req.carModel}</h3>${ctx.getBadgeHtml()}</div>
      <div class="card-body">
        <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
        <p><strong>Телефон:</strong> ${req.clientPhone || '—'}</p>
        <p><strong>Послуга:</strong> ${req.serviceTitle}</p>
        <p><strong>Бокс:</strong> ${boxText}</p>
        <p><strong>Вартість:</strong> ${req.price} грн</p>
        <p><strong>Дата:</strong> ${req.date}</p>
        ${boxSelect}
        <div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${actionBtn}
          <button type="button" class="btn btn-secondary" style="padding:8px 10px;font-size:13px;" onclick="handleStartEdit('${req.id}')">Редагувати</button>
          <button type="button" class="btn btn-secondary" style="padding:8px 10px;font-size:13px;color:#b91c1c;" onclick="handleDeleteRequest('${req.id}')">Видалити</button>
        </div>
      </div>
    `);
  });
}

function filterRequests() {
  const q = searchInput.value.toLowerCase().trim();
  const st = statusFilter.value;
  renderRequests(loadedRequests.filter(r =>
    (r.carModel.toLowerCase().includes(q) || r.licensePlate.toLowerCase().includes(q) || r.serviceTitle.toLowerCase().includes(q)) &&
    (st === 'all' || r.status === st)
  ));
}

window.handleAdvanceStatus = async function(id, nextStatus) {
  showAdminAlert(null, '');
  const req = loadedRequests.find(r => String(r.id) === String(id));
  if (!req) return;

  const payload = { status: nextStatus };
  if (nextStatus === 'in_progress') {
    const box = Number(document.getElementById(`box-${id}`)?.value || 1);
    const busy = loadedRequests.some(r => String(r.id) !== String(id) && r.status === 'in_progress' && Number(r.boxNumber) === box);
    if (busy) {
      showAdminAlert('error', `Бокс №${box} вже зайнятий іншим авто в роботі.`);
      return;
    }
    payload.boxNumber = box;
  }

  try {
    await window.autoserviceRepo.updateRequest(id, payload);
    await loadAdminRequests();
  } catch (err) {
    showAdminAlert('error', `Помилка оновлення статусу: ${err.message}`);
  }
};

window.handleStartEdit = id => { editingRequestId = id; filterRequests(); };
window.handleCancelEdit = () => { editingRequestId = null; filterRequests(); };

window.handleSaveEdit = async function(id) {
  const carModel = document.getElementById(`edit-model-${id}`).value.trim();
  const clientPhone = document.getElementById(`edit-phone-${id}`).value.trim();
  const serviceTitle = document.getElementById(`edit-service-${id}`).value.trim();
  const price = Number(document.getElementById(`edit-price-${id}`).value);

  if (carModel.length < 3 || !/^\d{10}$/.test(clientPhone) || serviceTitle.length < 3 || !price || price <= 0) {
    showAdminAlert('error', 'Перевірте поля: модель і послуга від 3 символів, телефон — 10 цифр, ціна > 0.');
    return;
  }

  try {
    await window.autoserviceRepo.updateRequest(id, { carModel, clientPhone, serviceTitle, price });
    editingRequestId = null;
    showAdminAlert('info', 'Дані заявки оновлено.');
    await loadAdminRequests();
  } catch (err) {
    showAdminAlert('error', `Помилка збереження: ${err.message}`);
  }
};

window.handleDeleteRequest = async function(id) {
  if (!confirm('Видалити заявку?')) return;
  try {
    await window.autoserviceRepo.deleteRequest(id);
    await loadAdminRequests();
  } catch (err) {
    showAdminAlert('error', `Помилка видалення: ${err.message}`);
  }
};

async function loadAdminRequests() {
  try {
    loadedRequests = await window.autoserviceRepo.getRequests();
    filterRequests();
  } catch (err) {
    showAdminAlert('error', `Не вдалося завантажити заявки: ${err.message}`);
  }
}

// === ПАКЕТИ ПОСЛУГ (OFFERS) ===
function renderAdminOffers() {
  if (!adminOffersGrid) return;
  adminOffersGrid.innerHTML = '';

  loadedOffers.forEach(offer => {
    appendCard(adminOffersGrid, `
      <div class="card-header"><h3 class="car-title">${offer.title}</h3><span class="badge badge-category">${offer.category}</span></div>
      <div class="card-body">
        <p>${offer.description}</p>
        <p style="margin-top:8px;"><strong>Вартість:</strong> ${offer.price} грн</p>
        <div style="margin-top:10px;display:flex;gap:8px;">
          <button type="button" class="btn btn-secondary" style="flex:1;padding:7px;font-size:13px;" onclick="handleEditOfferPrice('${offer.id}')">Змінити ціну</button>
          <button type="button" class="btn btn-secondary" style="padding:7px 10px;font-size:13px;color:#b91c1c;" onclick="handleDeleteOffer('${offer.id}')">Видалити</button>
        </div>
      </div>
    `);
  });
}

async function loadAdminOffers() {
  try {
    loadedOffers = await window.autoserviceRepo.getOffers();
    renderAdminOffers();
  } catch (err) {
    showAdminAlert('error', `Помилка завантаження каталогу: ${err.message}`);
  }
}

offerForm?.addEventListener('submit', async e => {
  e.preventDefault();
  const title = document.getElementById('offerTitle').value.trim();
  const category = document.getElementById('offerCategory').value.trim();
  const price = Number(document.getElementById('offerPrice').value);
  const description = document.getElementById('offerDescription').value.trim();

  if (!title || !category || !description || !price || price <= 0) {
    showAdminAlert('error', 'Заповніть усі поля послуги коректно.');
    return;
  }

  try {
    await window.autoserviceRepo.createOffer({ title, category, price, description });
    offerForm.reset();
    showAdminAlert('info', `Пакет «${title}» додано.`);
    await loadAdminOffers();
  } catch (err) {
    showAdminAlert('error', `Помилка додавання: ${err.message}`);
  }
});

window.handleEditOfferPrice = async function(id) {
  const offer = loadedOffers.find(o => String(o.id) === String(id));
  if (!offer) return;
  const raw = prompt(`Нова ціна для «${offer.title}» (грн):`, offer.price);
  if (raw === null) return;
  const price = Number(raw.replace(/\D/g, ''));
  if (!price || price <= 0) {
    showAdminAlert('error', 'Ціна має бути додатним числом.');
    return;
  }
  try {
    await window.autoserviceRepo.updateOffer(id, { price });
    await loadAdminOffers();
  } catch (err) {
    showAdminAlert('error', `Помилка оновлення ціни: ${err.message}`);
  }
};

window.handleDeleteOffer = async function(id) {
  const offer = loadedOffers.find(o => String(o.id) === String(id));
  if (!offer) return;
  const hasActive = loadedRequests.some(r => r.serviceTitle === offer.title && r.status !== 'completed');
  if (hasActive) {
    showAdminAlert('error', `Неможливо видалити «${offer.title}»: є активні заявки з цією послугою.`);
    return;
  }
  if (!confirm(`Видалити пакет «${offer.title}»?`)) return;
  try {
    await window.autoserviceRepo.deleteOffer(id);
    await loadAdminOffers();
  } catch (err) {
    showAdminAlert('error', `Помилка видалення: ${err.message}`);
  }
};

searchInput.addEventListener('input', filterRequests);
statusFilter.addEventListener('change', filterRequests);
btnRefresh.addEventListener('click', () => {
  showAdminAlert(null, '');
  editingRequestId = null;
  loadAdminRequests();
  loadAdminOffers();
});

document.addEventListener('DOMContentLoaded', () => {
  loadAdminRequests();
  loadAdminOffers();
});