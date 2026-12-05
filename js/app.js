// URL локального REST API (перевір, щоб json-server був запущений)
const API_URL = 'http://localhost:3000/orders';

// Елементи DOM
const ordersContainer = document.getElementById('ordersContainer');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');

// Локальне збереження отриманих даних
let allOrders = [];

// Отримання даних з db.json
async function fetchOrders() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`Помилка мережі: ${response.status}`);
    }
    allOrders = await response.json();
    renderOrders(allOrders);
  } catch (error) {
    console.error('Не вдалося завантажити дані:', error);
    ordersContainer.innerHTML = `
      <div style="grid-column: 1/-1; color: #dc2626; padding: 16px; background: #fee2e2; border-radius: 8px;">
        Не вдалося підключитися до сервера даних (json-server). Переконайтеся, що в терміналі запущено команду:<br>
        <code>npx json-server --watch db.json --port 3000</code>
      </div>
    `;
  }
}

// Функція перекладу статусів для бейджів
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

// Відмальовка карток на сторінці
function renderOrders(ordersToRender) {
  ordersContainer.innerHTML = '';

  if (ordersToRender.length === 0) {
    ordersContainer.innerHTML = '<p style="color: #6b7280; grid-column: 1/-1;">Заявок за вашим запитом не знайдено.</p>';
    return;
  }

  ordersToRender.forEach(order => {
    const card = document.createElement('div');
    card.className = 'order-card';
    card.innerHTML = `
      <div class="card-header">
        <h3 class="car-title">${order.carModel}</h3>
        ${getStatusBadge(order.status)}
      </div>
      <div class="card-body">
        <p><strong>Номер авто:</strong> <span class="plate">${order.licensePlate}</span></p>
        <p><strong>Послуга:</strong> ${order.serviceType}</p>
        <p><strong>Бокс:</strong> №${order.boxNumber}</p>
        <p><strong>Вартість:</strong> ${order.price} грн</p>
        <p><strong>Дата:</strong> ${order.date}</p>
      </div>
    `;
    ordersContainer.appendChild(card);
  });
}

// Фільтрація та живий пошук (ІІІ рівень)
function applyFilters() {
  const query = searchInput.value.toLowerCase().trim();
  const selectedStatus = statusFilter.value;

  const filtered = allOrders.filter(order => {
    const matchesSearch = 
      order.carModel.toLowerCase().includes(query) ||
      order.licensePlate.toLowerCase().includes(query) ||
      order.serviceType.toLowerCase().includes(query);

    const matchesStatus = (selectedStatus === 'all') || (order.status === selectedStatus);

    return matchesSearch && matchesStatus;
  });

  renderOrders(filtered);
}

// Слухачі подій для інпутів
searchInput.addEventListener('input', applyFilters);
statusFilter.addEventListener('change', applyFilters);

// Запуск при завантаженні сторінки
document.addEventListener('DOMContentLoaded', fetchOrders);