const requestsGrid = document.getElementById('requestsGrid');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');
const adminErrorBox = document.getElementById('adminErrorBox');
const btnRefresh = document.getElementById('btnRefresh');

let loadedRequests = [];

function getStatusBadge(status) {
  switch (status) {
    case 'pending':
      return '<span class="badge badge-pending">Очікує</span>';
    case 'in_progress':
      return '<span class="badge badge-progress">У роботі</span>';
    case 'completed':
      return '<span class="badge badge-completed">Виконано</span>';
    default:
      return `<span class="badge">${status}</span>`;
  }
}

function renderRequests(data) {
  requestsGrid.innerHTML = '';

  if (data.length === 0) {
    requestsGrid.innerHTML = '<p style="color: #6b7280; grid-column: 1/-1;">Заявок за вказаними критеріями не знайдено.</p>';
    return;
  }

  data.forEach(req => {
    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
      <div class="card-header">
        <h3 class="car-title">${req.carModel}</h3>
        ${getStatusBadge(req.status)}
      </div>
      <div class="card-body">
        <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
        <p><strong>Послуга:</strong> ${req.serviceTitle}</p>
        <p><strong>Бокс:</strong> №${req.boxNumber || '—'}</p>
        <p><strong>Вартість:</strong> ${req.price} грн</p>
        <p><strong>Дата:</strong> ${req.date}</p>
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

async function loadAdminRequests() {
  try {
    adminErrorBox.classList.add('hidden');
    // Використання патерну Repository для GET-запиту
    loadedRequests = await window.autoserviceRepo.getRequests();
    filterRequests();
  } catch (error) {
    console.error('Помилка завантаження requests:', error);
    adminErrorBox.textContent = `Не вдалося підключитися до сервера даних: ${error.message}. Переконайтеся, що запущено JSON Server на порту 3000.`;
    adminErrorBox.classList.remove('hidden');
  }
}

searchInput.addEventListener('input', filterRequests);
statusFilter.addEventListener('change', filterRequests);
btnRefresh.addEventListener('click', loadAdminRequests);

document.addEventListener('DOMContentLoaded', loadAdminRequests);