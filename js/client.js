const offersContainer = document.getElementById('offersContainer');
const offerSelect = document.getElementById('offerSelect');
const clientErrorBox = document.getElementById('clientErrorBox');
const clientSuccessBox = document.getElementById('clientSuccessBox');
const requestForm = document.getElementById('requestForm');
const clientPhoneInput = document.getElementById('clientPhone');

const checkPlateInput = document.getElementById('checkPlateInput');
const btnCheckStatus = document.getElementById('btnCheckStatus');
const statusResultContainer = document.getElementById('statusResultContainer');

let availableOffers = [];

// Миттєве очищення поля телефону від літер і спецсимволів (максимум 10 цифр)
clientPhoneInput.addEventListener('input', () => {
  clientPhoneInput.value = clientPhoneInput.value.replace(/\D/g, '').slice(0, 10);
});

function showClientMessage(type, text) {
  clientErrorBox.classList.add('hidden');
  clientSuccessBox.classList.add('hidden');

  if (type === 'error') {
    clientErrorBox.textContent = text;
    clientErrorBox.classList.remove('hidden');
  } else {
    clientSuccessBox.textContent = text;
    clientSuccessBox.classList.remove('hidden');
  }
}

async function loadClientOffers() {
  try {
    availableOffers = await window.autoserviceRepo.getOffers();

    offersContainer.innerHTML = '';
    offerSelect.innerHTML = '<option value="">-- Оберіть послугу зі списку --</option>';

    availableOffers.forEach(offer => {
      const card = document.createElement('div');
      card.className = 'order-card';
      card.innerHTML = `
        <div class="card-header">
          <h3 class="car-title">${offer.title}</h3>
          <span class="badge badge-category">${offer.category}</span>
        </div>
        <div class="card-body">
          <p>${offer.description}</p>
          <p style="margin-top: 10px;"><strong>Вартість:</strong> ${offer.price} грн</p>
        </div>
      `;
      offersContainer.appendChild(card);

      const opt = document.createElement('option');
      opt.value = offer.id;
      opt.textContent = `${offer.title} (${offer.price} грн)`;
      offerSelect.appendChild(opt);
    });
  } catch (error) {
    showClientMessage('error', `Не вдалося підключитися до сервера даних: ${error.message}`);
  }
}

// Відправка нової заявки (POST /requests) із валідацією полів
requestForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const carModel = document.getElementById('carModel').value.trim();
  const licensePlate = document.getElementById('licensePlate').value.trim().toUpperCase();
  const clientPhone = clientPhoneInput.value.trim();
  const selectedOfferId = offerSelect.value;

  if (carModel.length < 3) {
    showClientMessage('error', 'Вкажіть коректну марку та модель авто (мінімум 3 символи).');
    return;
  }

  if (licensePlate.length < 3 || licensePlate.length > 10) {
    showClientMessage('error', 'Державний номер повинен містити від 3 до 10 символів.');
    return;
  }

  if (!/^\d{10}$/.test(clientPhone)) {
    showClientMessage('error', 'Номер телефону має містити рівно 10 цифр (наприклад: 0501234567).');
    return;
  }

  if (!selectedOfferId) {
    showClientMessage('error', 'Будь ласка, оберіть пакет послуги зі списку.');
    return;
  }

  const chosenOffer = availableOffers.find(item => String(item.id) === String(selectedOfferId));
  if (!chosenOffer) {
    showClientMessage('error', 'Обрану послугу не знайдено в каталозі.');
    return;
  }

  const newRequest = {
    carModel,
    licensePlate,
    clientPhone,
    serviceTitle: chosenOffer.title,
    boxNumber: null,
    price: chosenOffer.price,
    date: new Date().toLocaleDateString('uk-UA'),
    status: 'pending'
  };

  try {
    await window.autoserviceRepo.createRequest(newRequest);
    showClientMessage('success', `Заявку для ${carModel} (${licensePlate}) успішно зареєстровано! Очікуйте призначення боксу.`);
    requestForm.reset();
  } catch (error) {
    showClientMessage('error', `Помилка збереження заявки: ${error.message}`);
  }
});

// Перевірка статусу за державним номером
btnCheckStatus.addEventListener('click', async () => {
  const plateQuery = checkPlateInput.value.trim().toUpperCase();
  statusResultContainer.innerHTML = '';

  if (!plateQuery) {
    showClientMessage('error', 'Введіть державний номер автомобіля для пошуку.');
    return;
  }

  try {
    const allRequests = await window.autoserviceRepo.getRequests();
    const matched = allRequests.filter(req => req.licensePlate.toUpperCase().includes(plateQuery));

    if (matched.length === 0) {
      statusResultContainer.innerHTML = `<p style="color: #6b7280; grid-column: 1/-1;">Заявок для номера «${plateQuery}» не знайдено.</p>`;
      return;
    }

    matched.forEach(req => {
      const stateContext = new window.RequestStateContext(req.status);
      const card = document.createElement('div');
      card.className = 'order-card';
      card.innerHTML = `
        <div class="card-header">
          <h3 class="car-title">${req.carModel}</h3>
          ${stateContext.getBadgeHtml()}
        </div>
        <div class="card-body">
          <p><strong>Номер авто:</strong> <span class="plate">${req.licensePlate}</span></p>
          <p><strong>Послуга:</strong> ${req.serviceTitle}</p>
          <p><strong>Призначений бокс:</strong> ${req.boxNumber ? '№' + req.boxNumber : 'Очікує розподілу'}</p>
          <p><strong>Вартість:</strong> ${req.price} грн</p>
          <p><strong>Дата подання:</strong> ${req.date}</p>
        </div>
      `;
      statusResultContainer.appendChild(card);
    });
  } catch (error) {
    showClientMessage('error', `Помилка пошуку заявки: ${error.message}`);
  }
});

document.addEventListener('DOMContentLoaded', loadClientOffers);