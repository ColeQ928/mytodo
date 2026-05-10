const kanban = {
  listId: null,
  config: null,
  todosByColumn: {},

  init() {
    document.getElementById('btnKanban')?.addEventListener('click', () => {
      this.show(sidebar.activeListId);
    });
    document.getElementById('btnKanbanBack')?.addEventListener('click', () => this.hide());
    document.getElementById('btnKanbanConfig')?.addEventListener('click', () => kanbanConfig.show());
  },

  async show(listId) {
    this.listId = listId;

    // Hide other views, show kanban
    document.getElementById('listView').style.display = 'none';
    document.getElementById('calendarView').style.display = 'none';
    document.getElementById('kanbanView').style.display = 'block';
    document.getElementById('btnKanban').classList.add('active');
    document.getElementById('btnCalendar').classList.remove('active');

    // Update title
    const list = sidebar.lists.find(l => l.id === listId);
    document.getElementById('kanbanTitle').textContent = list ? `${list.name} - 看板` : '看板';

    // Load board data
    await this.load();
  },

  hide() {
    document.getElementById('kanbanView').style.display = 'none';
    document.getElementById('listView').style.display = 'block';
    document.getElementById('btnKanban').classList.remove('active');
    sidebar.load();
    todoList.load();
  },

  async load() {
    try {
      const data = await api.getKanbanBoard(this.listId);
      if (!data.config) {
        // No config yet, show template selector
        kanbanConfig.showTemplateSelector();
        return;
      }
      this.config = data.config;
      this.todosByColumn = data.todosByColumn;
      this.render();
    } catch (err) {
      console.error('Failed to load kanban:', err);
      showToast(err.message, 'error');
    }
  },

  render() {
    const board = document.getElementById('kanbanBoard');
    if (!board || !this.config) return;

    let html = '';
    this.config.columns.forEach(col => {
      html += this.renderColumn(col);
    });
    board.innerHTML = html;
    this.bindEvents();
  },

  renderColumn(col) {
    const todos = this.todosByColumn[col.id] || [];
    let html = `<div class="kanban-column" data-col-id="${col.id}">`;
    html += `<div class="kanban-column-header"><h3 class="kanban-column-title">${this.esc(col.name)}</h3><span class="kanban-column-count">${todos.length}</span></div>`;
    html += `<div class="kanban-column-body">`;

    todos.forEach(todo => {
      html += this.renderTodoCard(todo);
    });

    html += `</div></div>`;
    return html;
  },

  renderTodoCard(todo) {
    const dueDate = todo.due_date ? new Date(todo.due_date) : null;
    let dueText = '';
    if (dueDate) {
      dueText = `${dueDate.getMonth() + 1}/${dueDate.getDate()}`;
    }
    const priorityColors = ['#BFBFBF', '#4A90D9', '#FA8C16', '#FF4D4F'];
    const priorityLabels = ['低', '中', '高', '紧急'];
    const color = priorityColors[todo.priority] || '#4A90D9';
    const label = priorityLabels[todo.priority] || '中';

    let html = `<div class="kanban-card" data-todo-id="${todo.id}" draggable="true">`;
    html += `<div class="kanban-card-priority" style="background: ${color}"></div>`;
    html += `<div class="kanban-card-content">`;
    html += `<div class="kanban-card-title">${this.esc(todo.title)}</div>`;
    html += `<div class="kanban-card-meta">`;
    if (dueText) html += `<span class="kanban-card-date">📅 ${dueText}</span>`;
    html += `<span class="kanban-card-priority-label" style="color: ${color}">${label}</span>`;
    html += `</div></div></div>`;
    return html;
  },

  bindEvents() {
    const board = document.getElementById('kanbanBoard');
    if (!board) return;

    // Card click to edit
    board.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.kanban-card')) {
          editModal.show(card.dataset.todoId);
        }
      });

      // Drag start
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', card.dataset.todoId);
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('kanban-card-dragging');
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('kanban-card-dragging');
      });
    });

    // Column drop zones
    board.querySelectorAll('.kanban-column-body').forEach(body => {
      body.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        body.closest('.kanban-column').classList.add('kanban-column-dragover');
      });

      body.addEventListener('dragleave', (e) => {
        const column = body.closest('.kanban-column');
        if (!column.contains(e.relatedTarget)) {
          column.classList.remove('kanban-column-dragover');
        }
      });

      body.addEventListener('drop', async (e) => {
        e.preventDefault();
        const column = body.closest('.kanban-column');
        column.classList.remove('kanban-column-dragover');
        const todoId = e.dataTransfer.getData('text/plain');
        const colId = column.dataset.colId;
        if (todoId && colId) {
          await this.onDrop(todoId, colId);
        }
      });
    });
  },

  async onDrop(todoId, colId) {
    try {
      await api.moveTodoToList(this.listId, todoId, colId, this.config.columns);
      showToast('任务已移动', 'success');
      await this.load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async refresh() {
    await this.load();
  },

  esc(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.textContent;
  }
};
