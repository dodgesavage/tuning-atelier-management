const offersContainer = document.getElementById('offersContainer');
const offerSelect = document.getElementById('offerSelect');
const clientErrorBox = document.getElementById('clientErrorBox');

async function loadClientOffers() {
  try {
    clientErrorBox.classList.add('hidden');
    // Використання патерну Repository для GET-запиту
    const offers = await window.autoserviceRepo.getOffers();

    offersContainer.innerHTML = '';
    offerSelect.innerHTML = '<option value="">-- Оберіть послугу зі списку --</option>';

    if (offers.length === 0) {
      offersContainer.innerHTML = '<p style="color: #6b7280;">Каталог пропозицій наразі порожній.</p>';
      return;
    }

    offers.forEach(offer => {
      // Побудова карток пропозицій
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

      // Додавання у select форми
      const opt = document.createElement('option');
      opt.value = offer.id;
      opt.textContent = `${offer.title} (${offer.price} грн)`;
      offerSelect.appendChild(opt);
    });
  } catch (error) {
    console.error('Помилка завантаження offers:', error);
    clientErrorBox.textContent = `Не вдалося підключитися до сервера даних: ${error.message}. Переконайтеся, що запущено JSON Server на порту 3000.`;
    clientErrorBox.classList.remove('hidden');
  }
}

document.addEventListener('DOMContentLoaded', loadClientOffers);