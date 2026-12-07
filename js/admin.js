const requestsGrid = document.getElementById('requestsGrid');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const adminErrorBox = document.getElementById('adminErrorBox');
const adminInfoBox = document.getElementById('adminInfoBox');
const btnRefresh = document.getElementById('btnRefresh');

let loadedRequests = [];
let editingRequestId = null;

function showAdminAlert(type, message) {
  adminErrorBox.classList.add('hidden');
  adminInfoBox.classList.add('hidden');

  if (!message) return;

  if (type === 'error') {
    adminErrorBox.textContent = message;
    adminErrorBox.classList.remove('hidden');
  } else {
    adminInfoBox.textContent = message;
    adminInfoBox.classList.remove('hidden');
  }
}

// Візуальний статус боксів (1, 2, 3) зверху над списком
function renderBoxesStatus() {
  let boxesBar = document.getElementById('boxesStatusBar');
  if (!boxesBar) {
    boxesBar = document.createElement('section');
    boxesBar.id = 'boxesStatusBar';
    boxesBar.className = 'panel-card';
    boxesBar.style.padding = '14px 18px';
    requestsGrid.parentNode.insertBefore(boxesBar, requestsGrid);
  }

  const boxesHtml = [1, 2, 3].map(boxNum => {
    const activeCar = loadedRequests.find(
      r => r.status === 'in_progress' && Number(r.boxNumber) === boxNum
    );
    if (activeCar) {
      return `<span class="badge badge-pending" style="font-size: 13px; padding: 6px 12px;">Бокс №${boxNum}: Зайнятий (${activeCar.carModel})</span>`;
    }
    return `<span class="badge badge-completed" style="font-size: 13px; padding: 6px 12px;">Бокс №${boxNum}: Вільний</span>`;
  }).join(' ');

  boxesBar.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
      <strong style="font-size: 14px; color: #111827;">Стан робочих боксів:</strong>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">${boxesHtml}</div>
    </div>
  `;
}

function renderRequests(data) {
  renderBoxesStatus();
  requestsGrid.innerHTML = '';

  if (data.length === 0) {
    requestsGrid.innerHTML = '<p style="color: #6b7280; grid-column: 1/-1;">Заявок за вказаними критеріями не знайдено.</p>';
    return;
  }

  data.forEach(req => {
    const stateContext = new window.RequestStateContext(req.status);
    const isEditing = String(editingRequestId) === String(req.id);
    const card = document.createElement('div');
    card.className = 'order-card';

    // Вбудоване редагування
    if (isEditing) {
      card.innerHTML = `
        <div class="card-header">
          <div style="flex: 1; margin-right: 10px;">
            <label style="font-size: 11px; font-weight: 600; color: #374151; display: block;">Марка, модель та модифікація:</label>
            <input type="text" id="edit-model-${req.id}" value="${req.carModel}"
              style="width: 100%; padding: 6px 8px; margin-top: 2px; border: 1px solid #2563eb; border-radius: 6px; font-weight: 600;">
          </div>
          ${stateContext.getBadgeHtml()}
        </div>
        <div class="card-body" style="display: flex; flex-direction: column; gap: 8px;">
          <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
          <div>
            <label style="font-size: 12px; font-weight: 600; color: #374151;">Телефон (10 цифр):</label>
            <input type="tel" id="edit-phone-${req.id}" value="${req.clientPhone || ''}" maxlength="10"
              oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 10)"
              style="width: 100%; padding: 6px 8px; margin-top: 2px; border: 1px solid #2563eb; border-radius: 6px;">
          </div>
          <div>
            <label style="font-size: 12px; font-weight: 600; color: #374151;">Послуга:</label>
            <input type="text" id="edit-service-${req.id}" value="${req.serviceTitle}"
              style="width: 100%; padding: 6px 8px; margin-top: 2px; border: 1px solid #2563eb; border-radius: 6px;">
          </div>
          <div>
            <label style="font-size: 12px; font-weight: 600; color: #374151;">Вартість (грн):</label>
            <input type="text" inputmode="numeric" id="edit-price-${req.id}" value="${req.price}"
              oninput="this.value = this.value.replace(/\\D/g, '')"
              style="width: 100%; padding: 6px 8px; margin-top: 2px; border: 1px solid #2563eb; border-radius: 6px;">
          </div>
          <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #f3f4f6; display: flex; gap: 8px;">
            <button type="button" class="btn btn-primary" style="flex: 1; padding: 8px 10px; font-size: 13px;" onclick="handleSaveEdit('${req.id}')">Зберегти</button>
            <button type="button" class="btn btn-secondary" style="padding: 8px 10px; font-size: 13px;" onclick="handleCancelEdit()">Скасувати</button>
          </div>
        </div>
      `;
      requestsGrid.appendChild(card);
      return;
    }

    
    const nextStatus = stateContext.getNextStatus();
    const actionText = stateContext.getActionText();

    const boxSelectorHtml = req.status === 'pending'
      ? `
        <div style="margin-top: 12px; padding: 10px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; display: flex; align-items: center; justify-content: space-between;">
          <label for="box-${req.id}" style="font-size: 13px; font-weight: 600; color: #374151;">Оберіть бокс:</label>
          <select id="box-${req.id}" style="padding: 6px 10px; border-radius: 6px; border: 1px solid #d1d5db; font-weight: 600;">
            <option value="1">Бокс №1</option>
            <option value="2">Бокс №2</option>
            <option value="3">Бокс №3</option>
          </select>
        </div>
      `
      : '';

    const actionButtonHtml = nextStatus
      ? `<button type="button" class="btn btn-primary" style="flex: 1; padding: 8px 12px; font-size: 13px;" onclick="handleAdvanceStatus('${req.id}', '${nextStatus}')">${actionText}</button>`
      : `<span style="font-size: 13px; color: #059669; font-weight: 600; align-self: center;">✓ Замовлення закрито</span>`;

    const boxDisplayText = req.boxNumber
      ? (req.status === 'completed' ? `№${req.boxNumber} (звільнено)` : `№${req.boxNumber}`)
      : 'Не призначено';

    card.innerHTML = `
      <div class="card-header">
        <h3 class="car-title">${req.carModel}</h3>
        ${stateContext.getBadgeHtml()}
      </div>
      <div class="card-body">
        <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
        <p><strong>Телефон:</strong> ${req.clientPhone || 'Не вказано'}</p>
        <p><strong>Послуга:</strong> ${req.serviceTitle}</p>
        <p><strong>Бокс:</strong> ${boxDisplayText}</p>
        <p><strong>Вартість:</strong> ${req.price} грн</p>
        <p><strong>Дата:</strong> ${req.date}</p>
        ${boxSelectorHtml}
        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">
          ${actionButtonHtml}
          <button type="button" class="btn btn-secondary" style="padding: 8px 10px; font-size: 13px;" onclick="handleStartEdit('${req.id}')">Редагувати</button>
          <button type="button" class="btn btn-secondary" style="padding: 8px 10px; font-size: 13px; color: #b91c1c;" onclick="handleDeleteRequest('${req.id}')">Видалити</button>
        </div>
      </div>
    `;
    requestsGrid.appendChild(card);
  });
}

function filterRequests() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedStatus = statusFilter.value;

  const result = loadedRequests.filter(item => {
    const matchesSearch =
      item.carModel.toLowerCase().includes(query) ||
      item.licensePlate.toLowerCase().includes(query) ||
      item.serviceTitle.toLowerCase().includes(query);

    const matchesStatus = (selectedStatus === 'all') || (item.status === selectedStatus);

    return matchesSearch && matchesStatus;
  });

  renderRequests(result);
}

// Зміна статусу через патерн State та контроль зайнятості боксів
window.handleAdvanceStatus = async function(id, nextStatus) {
  showAdminAlert(null, '');
  const currentReq = loadedRequests.find(r => String(r.id) === String(id));
  if (!currentReq) return;

  const updatedFields = { status: nextStatus };

  if (nextStatus === 'in_progress') {
    const boxSelect = document.getElementById(`box-${id}`);
    const chosenBox = boxSelect ? Number(boxSelect.value) : 1;

    const isBoxBusy = loadedRequests.some(
      r => String(r.id) !== String(id) && r.status === 'in_progress' && Number(r.boxNumber) === chosenBox
    );

    if (isBoxBusy) {
      showAdminAlert('error', `Помилка розподілу: Бокс №${chosenBox} зараз зайнятий іншим автомобілем у роботі! Оберіть інший бокс або завершіть попереднє замовлення.`);
      return;
    }

    updatedFields.boxNumber = chosenBox;
  }

  try {
    await window.autoserviceRepo.updateRequest(id, updatedFields);
    showAdminAlert('info', `Статус заявки для ${currentReq.carModel} успішно оновлено.`);
    await loadAdminRequests();
  } catch (error) {
    showAdminAlert('error', `Не вдалося оновити статус: ${error.message}`);
  }
};

// Увімкнення вбудованого редагування прямо в картці
window.handleStartEdit = function(id) {
  showAdminAlert(null, '');
  editingRequestId = id;
  filterRequests();
};

// Скасування редагування
window.handleCancelEdit = function() {
  editingRequestId = null;
  filterRequests();
};

// Збереження відредагованих полів картки (PATCH)
window.handleSaveEdit = async function(id) {
  const req = loadedRequests.find(r => String(r.id) === String(id));
  if (!req) return;

  const modelVal = document.getElementById(`edit-model-${id}`).value.trim();
  const phoneVal = document.getElementById(`edit-phone-${id}`).value.trim();
  const serviceVal = document.getElementById(`edit-service-${id}`).value.trim();
  const priceVal = Number(document.getElementById(`edit-price-${id}`).value);

  if (modelVal.length < 3) {
    showAdminAlert('error', 'Вкажіть коректну марку та модель авто (мінімум 3 символи).');
    return;
  }
  if (!/^\d{10}$/.test(phoneVal)) {
    showAdminAlert('error', 'Номер телефону має складатися рівно з 10 цифр.');
    return;
  }
  if (serviceVal.length < 3) {
    showAdminAlert('error', 'Вкажіть коректну назву послуги (мінімум 3 символи).');
    return;
  }
  if (isNaN(priceVal) || priceVal <= 0) {
    showAdminAlert('error', 'Вартість робіт має бути додатним числом.');
    return;
  }

  try {
    await window.autoserviceRepo.updateRequest(id, {
      carModel: modelVal,
      clientPhone: phoneVal,
      serviceTitle: serviceVal,
      price: priceVal
    });
    editingRequestId = null;
    showAdminAlert('info', `Дані заявки для ${modelVal} успішно збережено.`);
    await loadAdminRequests();
  } catch (error) {
    showAdminAlert('error', `Помилка збереження змін: ${error.message}`);
  }
};

// Видалення заявки
window.handleDeleteRequest = async function(id) {
  if (!confirm('Ви дійсно хочете видалити цю заявку з журналу?')) {
    return;
  }

  try {
    await window.autoserviceRepo.deleteRequest(id);
    showAdminAlert('info', 'Заявку видалено з бази даних.');
    await loadAdminRequests();
  } catch (error) {
    showAdminAlert('error', `Помилка видалення: ${error.message}`);
  }
};

async function loadAdminRequests() {
  try {
    loadedRequests = await window.autoserviceRepo.getRequests();
    filterRequests();
  } catch (error) {
    showAdminAlert('error', `Не вдалося підключитися до сервера даних: ${error.message}`);
  }
}

searchInput.addEventListener('input', filterRequests);
statusFilter.addEventListener('change', filterRequests);
btnRefresh.addEventListener('click', () => {
  showAdminAlert(null, '');
  editingRequestId = null
  loadAdminRequests();
});

document.addEventListener('DOMContentLoaded', loadAdminRequests);