const calendar = {
  year: new Date().getFullYear(),
  month: new Date().getMonth() + 1,
  todos: [],
  active: false,

  init() {
    document.getElementById('btnCalendar')?.addEventListener('click', () => this.show());
    document.getElementById('btnCalendarBack')?.addEventListener('click', () => this.hide());
    document.getElementById('btnCalPrevMonth')?.addEventListener('click', () => this.prevMonth());
    document.getElementById('btnCalNextMonth')?.addEventListener('click', () => this.nextMonth());
  },

  show() {
    this.active = true;
    document.getElementById('listView').style.display = 'none';
    document.getElementById('calendarView').style.display = 'block';
    document.getElementById('btnCalendar').classList.add('active');
    this.load(this.year, this.month);
  },

  hide() {
    this.active = false;
    document.getElementById('calendarView').style.display = 'none';
    document.getElementById('listView').style.display = 'block';
    document.getElementById('btnCalendar').classList.remove('active');
    sidebar.load();
    todoList.load();
  },

  async load(year, month) {
    this.year = year;
    this.month = month;
    try {
      const data = await api.getCalendarTodos(year, month);
      this.todos = data.todos;
      this.updateHeader();
      this.render();
    } catch (err) {
      console.error('Failed to load calendar:', err);
    }
  },

  updateHeader() {
    document.getElementById('calMonthYear').textContent = `${this.year}年${this.month}月`;
  },

  prevMonth() {
    if (this.month === 1) {
      this.month = 12;
      this.year--;
    } else {
      this.month--;
    }
    this.load(this.year, this.month);
  },

  nextMonth() {
    if (this.month === 12) {
      this.month = 1;
      this.year++;
    } else {
      this.month++;
    }
    this.load(this.year, this.month);
  },

  render() {
    const grid = document.getElementById('calGrid');
    if (!grid) return;

    const firstDay = new Date(this.year, this.month - 1, 1);
    const lastDay = new Date(this.year, this.month, 0);
    const startDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const today = new Date();
    const isCurrentMonth = today.getFullYear() === this.year && (today.getMonth() + 1) === this.month;
    const todayDate = isCurrentMonth ? today.getDate() : null;

    let html = '';
    let dayCount = 0;

    // Calculate total cells needed (up to 6 rows = 42 cells)
    const totalCells = 42;

    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startDayOfWeek + 1;
      const isCurrentMonthDay = dayNum >= 1 && dayNum <= daysInMonth;
      const dateStr = isCurrentMonthDay ? `${this.year}-${String(this.month).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}` : null;
      const isToday = dayNum === todayDate;

      const dayTodos = isCurrentMonthDay ? this.todos.filter(t => t.due_date && t.due_date.startsWith(dateStr)) : [];

      html += `<div class="cal-day ${!isCurrentMonthDay ? 'cal-day-other' : ''} ${isToday ? 'cal-day-today' : ''}" ${dateStr ? `data-date="${dateStr}"` : ''}>`;
      html += `<div class="cal-day-num">${isCurrentMonthDay ? dayNum : ''}</div>`;

      if (isCurrentMonthDay) {
        html += `<div class="cal-day-todos">`;
        dayTodos.slice(0, 4).forEach(todo => {
          const priorityColors = ['#BFBFBF', '#4A90D9', '#FA8C16', '#FF4D4F'];
          const color = priorityColors[todo.priority] || '#4A90D9';
          html += `<div class="cal-todo-item" data-id="${todo.id}" draggable="true" style="border-left: 2px solid ${color}">`;
          html += `<span class="cal-todo-title">${this.esc(todo.title)}</span>`;
          html += `</div>`;
        });
        if (dayTodos.length > 4) {
          html += `<div class="cal-todo-more">+${dayTodos.length - 4}</div>`;
        }
        html += `</div>`;
      }

      html += `</div>`;
    }

    grid.innerHTML = html;
    this.bindEvents();
  },

  bindEvents() {
    // Click day to create todo
    document.querySelectorAll('.cal-day[data-date]').forEach(day => {
      day.addEventListener('click', (e) => {
        if (e.target.closest('.cal-todo-item')) return;
        const date = day.dataset.date;
        this.onDateClick(date);
      });
    });

    // Click todo to edit
    document.querySelectorAll('.cal-todo-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = item.dataset.id;
        editModal.show(id);
      });

      // Drag start
      item.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', item.dataset.id);
        e.dataTransfer.effectAllowed = 'move';
        item.style.opacity = '0.5';
      });

      item.addEventListener('dragend', () => {
        item.style.opacity = '1';
      });
    });

    // Drop on day
    document.querySelectorAll('.cal-day[data-date]').forEach(day => {
      day.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        day.classList.add('cal-day-dragover');
      });

      day.addEventListener('dragleave', () => {
        day.classList.remove('cal-day-dragover');
      });

      day.addEventListener('drop', async (e) => {
        e.preventDefault();
        day.classList.remove('cal-day-dragover');
        const todoId = e.dataTransfer.getData('text/plain');
        const newDate = day.dataset.date;
        if (todoId && newDate) {
          await this.onTodoDrag(todoId, newDate);
        }
      });
    });
  },

  onDateClick(date) {
    // Show todo form with date prefilled
    document.getElementById('listView').style.display = 'block';
    document.getElementById('calendarView').style.display = 'none';
    todoForm.show();
    document.getElementById('todoDueDate').value = date;
  },

  async onTodoDrag(todoId, newDate) {
    try {
      await api.updateTodo(todoId, { due_date: newDate });
      showToast('任务日期已更新', 'success');
      this.load(this.year, this.month);
      todoList.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  esc(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.textContent;
  }
};
