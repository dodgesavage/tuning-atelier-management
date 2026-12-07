// Патерн Repository: централізований доступ до REST API без втручання в DOM
class AutoserviceRepository {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  // GET: Отримання каталогу пропозицій
  async getOffers() {
    const response = await fetch(`${this.baseUrl}/offers`);
    if (!response.ok) {
      throw new Error(`Помилка отримання каталогу послуг (${response.status})`);
    }
    return await response.json();
  }

  // GET: Отримання всіх заявок
  async getRequests() {
    const response = await fetch(`${this.baseUrl}/requests`);
    if (!response.ok) {
      throw new Error(`Помилка отримання заявок (${response.status})`);
    }
    return await response.json();
  }

  // POST: Додавання нової пропозиції тюнінгу
  async createOffer(offerData) {
    const response = await fetch(`${this.baseUrl}/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(offerData)
    });
    if (!response.ok) {
      throw new Error(`Не вдалося додати пропозицію (${response.status})`);
    }
    return await response.json();
  }

  // PATCH: Оновлення пропозиції
  async updateOffer(id, updatedFields) {
    const response = await fetch(`${this.baseUrl}/offers/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedFields)
    });
    if (!response.ok) {
      throw new Error(`Не вдалося оновити пропозицію (${response.status})`);
    }
    return await response.json();
  }

  // DELETE: Видалення пропозиції
  async deleteOffer(id) {
    const response = await fetch(`${this.baseUrl}/offers/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      throw new Error(`Не вдалося видалити пропозицію (${response.status})`);
    }
    return true;
  }
}

window.autoserviceRepo = new AutoserviceRepository();