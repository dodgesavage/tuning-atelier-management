const requestsGrid = document.getElementById('requestsGrid');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const adminErrorBox = document.getElementById('adminErrorBox');
const adminInfoBox = document.getElementById('adminInfoBox');
const btnRefresh = document.getElementById('btnRefresh');

let loadedRequests = [];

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

    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
      <div class="card-header">
        <h3 class="car-title">${req.carModel}</h3>
        ${stateContext.getBadgeHtml()}
      </div>
      <div class="card-body">
        <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
        <p><strong>Телефон:</strong> ${req.clientPhone || 'Не вказано'}</p>
        <p><strong>Послуга:</strong> ${req.serviceTitle}</p>
        <p><strong>Бокс:</strong> ${req.boxNumber ? '№' + req.boxNumber : 'Не призначено'}</p>
        <p><strong>Вартість:</strong> ${req.price} грн</p>
        <p><strong>Дата:</strong> ${req.date}</p>
        ${boxSelectorHtml}
        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
          ${actionButtonHtml}
          <button type="button" class="btn btn-secondary" style="padding: 8px 12px; font-size: 13px; color: #b91c1c;" onclick="handleDeleteRequest('${req.id}')">Видалити</button>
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
  loadAdminRequests();
});

document.addEventListener('DOMContentLoaded', loadAdminRequests);