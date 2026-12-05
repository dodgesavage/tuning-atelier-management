// Патерн Repository: централізований доступ до ресурсів API без втручання в DOM
class AutoserviceRepository {
  constructor(baseUrl = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  // Отримання списку пропозицій (offers) через GET
  async getOffers() {
    const response = await fetch(`${this.baseUrl}/offers`);
    if (!response.ok) {
      throw new Error(`Помилка отримання каталогу послуг (Статус: ${response.status})`);
    }
    return await response.json();
  }

  // Отримання списку заявок (requests) через GET
  async getRequests() {
    const response = await fetch(`${this.baseUrl}/requests`);
    if (!response.ok) {
      throw new Error(`Помилка отримання журналу заявок (Статус: ${response.status})`);
    }
    return await response.json();
  }
}

// Створюємо єдиний екземпляр репозиторію для проєкту
window.autoserviceRepo = new AutoserviceRepository();