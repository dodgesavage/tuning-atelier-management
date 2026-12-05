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

  // POST: Створення нової заявки клієнтом
  async createRequest(requestData) {
    const response = await fetch(`${this.baseUrl}/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestData)
    });
    if (!response.ok) {
      throw new Error(`Не вдалося створити заявку (${response.status})`);
    }
    return await response.json();
  }

  // PATCH: Оновлення статусу та номера боксу
  async updateRequest(id, updatedFields) {
    const response = await fetch(`${this.baseUrl}/requests/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updatedFields)
    });
    if (!response.ok) {
      throw new Error(`Не вдалося оновити заявку (${response.status})`);
    }
    return await response.json();
  }

  // DELETE: Видалення заявки
  async deleteRequest(id) {
    const response = await fetch(`${this.baseUrl}/requests/${id}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      throw new Error(`Не вдалося видалити заявку (${response.status})`);
    }
    return true;
  }
}

window.autoserviceRepo = new AutoserviceRepository();