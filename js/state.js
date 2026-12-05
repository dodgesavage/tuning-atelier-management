// Базовий клас стану заявки (Патерн GoF: State)
class RequestState {
  getLabel() {
    throw new Error('Метод getLabel() має бути реалізований');
  }
  getBadgeClass() {
    throw new Error('Метод getBadgeClass() має бути реалізований');
  }
  getNextStatus() {
    return null;
  }
  getActionButtonText() {
    return null;
  }
}

// Стан 1: Очікує на прийняття в роботу
class PendingState extends RequestState {
  getLabel() {
    return 'Очікує';
  }
  getBadgeClass() {
    return 'badge-pending';
  }
  getNextStatus() {
    return 'in_progress';
  }
  getActionButtonText() {
    return 'Взяти в роботу';
  }
}

// Стан 2: Автомобіль у роботі в боксі
class InProgressState extends RequestState {
  getLabel() {
    return 'У роботі';
  }
  getBadgeClass() {
    return 'badge-progress';
  }
  getNextStatus() {
    return 'completed';
  }
  getActionButtonText() {
    return 'Завершити роботи';
  }
}

// Стан 3: Роботи виконано (кінцевий стан)
class CompletedState extends RequestState {
  getLabel() {
    return 'Виконано';
  }
  getBadgeClass() {
    return 'badge-completed';
  }
  getNextStatus() {
    return null;
  }
  getActionButtonText() {
    return null;
  }
}

// Контекст стану, який прив'язується до об'єкта заявки
class RequestStateContext {
  constructor(status) {
    this.setStateByKey(status);
  }

  setStateByKey(status) {
    switch (status) {
      case 'pending':
        this.state = new PendingState();
        break;
      case 'in_progress':
        this.state = new InProgressState();
        break;
      case 'completed':
        this.state = new CompletedState();
        break;
      default:
        this.state = new PendingState();
    }
  }

  getBadgeHtml() {
    return `<span class="badge ${this.state.getBadgeClass()}">${this.state.getLabel()}</span>`;
  }

  getNextStatus() {
    return this.state.getNextStatus();
  }

  getActionText() {
    return this.state.getActionButtonText();
  }
}

window.RequestStateContext = RequestStateContext;