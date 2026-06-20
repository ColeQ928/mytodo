const todoList = {
  todos: [],
  filters: { status: 'all', priority: '', search: '' },

  init() {
    this.bindEvents();
    todoForm.init();
    editModal.init();
  },

  async load() {
    try {
      const params = { list_id: sidebar.activeListId, ...this.filters };
      const data = await api.getTodos(params);
      this.todos = data.todos;
      this.render();
    } catch (err) {
      console.error('Failed to load todos:', err);
      document.getElementById('todoList').innerHTML = '<div class="empty-state"><div class="empty-state-text" style="color:red;">加载失败: ' + err.message + '</div></div>';
    }
  },

  updateHeader() {
    const list = sidebar.getActiveList();
    document.getElementById('currentListName').textContent = list ? list.name : 'Inbox';
  },

  render() {
    const activeTodos = this.todos.filter(t => !t.is_completed);
    const completedTodos = this.todos.filter(t => t.is_completed);

    const listEl = document.getElementById('todoList');
    if (activeTodos.length === 0) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-text">暂无任务，点击"新建任务"开始</div></div>';
    } else {
      listEl.innerHTML = activeTodos.map(todo => this.renderTodoItem(todo)).join('');
    }

    const completedSection = document.getElementById('completedSection');
    const completedHeader = document.getElementById('completedHeader');
    const completedList = document.getElementById('completedList');
    if (completedTodos.length > 0) {
      completedSection.style.display = 'block';
      completedHeader.textContent = `已完成 (${completedTodos.length})`;
      completedList.innerHTML = completedTodos.map(todo => this.renderTodoItem(todo)).join('');
    } else {
      completedSection.style.display = 'none';
    }
  },

  renderTodoItem(todo) {
    const dueDate = todo.due_date ? new Date(todo.due_date) : null;
    const now = new Date();
    let dueClass = '', dueText = '';
    if (dueDate) {
      if (dueDate < now && !todo.is_completed) dueClass = 'overdue';
      else if (dueDate.toDateString() === now.toDateString()) dueClass = 'today';
      dueText = formatDate(dueDate);
    }
    const priorityLabel = ['低', '中', '高', '紧急'][todo.priority] || '中';
    const priorityClass = ['priority-low', 'priority-medium', 'priority-high', 'priority-urgent'][todo.priority] || 'priority-medium';
    let subtaskHtml = '';
    if (todo.subtasks && todo.subtasks.length > 0) {
      const done = todo.subtasks.filter(s => s.is_completed).length;
      subtaskHtml = `<div class="todo-subtasks-preview">${done}/${todo.subtasks.length} 子任务</div>`;
    }
    return `<div class="todo-item ${todo.is_completed ? 'completed' : ''}" data-id="${todo.id}">
      <input type="checkbox" class="todo-checkbox" ${todo.is_completed ? 'checked' : ''}>
      <div class="todo-content">
        <div class="todo-title">${this.esc(todo.title)}</div>
        ${todo.description ? `<div class="todo-description">${this.esc(todo.description)}</div>` : ''}
        <div class="todo-meta">
          ${dueText ? `<span class="todo-due ${dueClass}">📅 ${dueText}</span>` : ''}
          <span class="todo-priority"><span class="priority-dot ${priorityClass}"></span>${priorityLabel}</span>
          ${todo.reminder_time ? `<span>🔔 ${formatDate(new Date(todo.reminder_time))}</span>` : ''}
        </div>
        ${subtaskHtml}
      </div>
      <div class="todo-actions"><button class="btn-edit">编辑</button><button class="btn-delete-todo">删除</button></div>
    </div>`;
  },

  bindEvents() {
    document.getElementById('filterStatus').addEventListener('change', e => { this.filters.status = e.target.value; this.load(); });
    document.getElementById('filterPriority').addEventListener('change', e => { this.filters.priority = e.target.value; this.load(); });
    let t;
    const searchInput = document.getElementById('searchInput');
    const searchClear = document.getElementById('searchClear');
    searchInput.addEventListener('input', e => {
      const val = e.target.value.trim();
      searchClear.style.display = val ? 'block' : 'none';
      clearTimeout(t);
      t = setTimeout(() => {
        if (val === '') {
          this.filters.search = null;
        } else {
          this.filters.search = val;
        }
        this.load();
      }, 300);
    });
    searchClear.addEventListener('click', () => {
      searchInput.value = '';
      searchClear.style.display = 'none';
      this.filters.search = null;
      this.load();
      searchInput.focus();
    });
    document.getElementById('btnAdd').addEventListener('click', () => todoForm.show());
    document.getElementById('todoList').addEventListener('click', async e => this._handleTodoClick(e));
    document.getElementById('completedList').addEventListener('click', async e => this._handleTodoClick(e));
  },

  async _handleTodoClick(e) {
    const item = e.target.closest('.todo-item');
    if (!item) return;
    const id = item.dataset.id;
    if (e.target.classList.contains('todo-checkbox')) {
      try { await api.toggleComplete(id); this.load(); } catch (err) { showToast(err.message, 'error'); }
    } else if (e.target.classList.contains('btn-edit')) {
      editModal.show(id);
    } else if (e.target.classList.contains('btn-delete-todo')) {
      if (confirm('确定删除此任务吗？')) {
        try { await api.deleteTodo(id); this.load(); showToast('任务已删除', 'success'); } catch (err) { showToast(err.message, 'error'); }
      }
    }
  },

  esc(t) { const d = document.createElement('div'); d.textContent = t; return d.textContent; }
};

// Todo Form (Create)
const todoForm = {
  init() {
    document.getElementById('btnSaveTodo').addEventListener('click', () => this.save());
    document.getElementById('btnCancelTodo').addEventListener('click', () => this.hide());
    document.getElementById('todoTitle').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); this.save(); } });
  },
  show() {
    document.getElementById('todoForm').style.display = 'block';
    ['todoTitle', 'todoDescription'].forEach(id => document.getElementById(id).value = '');
    // 设置默认日期为今天
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    document.getElementById('todoDueDate').value = todayStr + 'T08:00';
    document.getElementById('todoReminder').value = '';
    document.getElementById('todoPriority').value = '1';
    document.getElementById('todoTitle').focus();
  },
  hide() { document.getElementById('todoForm').style.display = 'none'; },
  async save() {
    const title = document.getElementById('todoTitle').value.trim();
    if (!title) { showToast('请输入任务标题', 'error'); return; }
    const dueDate = document.getElementById('todoDueDate').value;
    try {
      await api.createTodo({ title, description: document.getElementById('todoDescription').value.trim(), list_id: sidebar.activeListId, due_date: dueDate || new Date().toISOString().split('T')[0], reminder_time: document.getElementById('todoReminder').value || null, priority: parseInt(document.getElementById('todoPriority').value) });
      this.hide(); todoList.load(); showToast('任务创建成功', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  }
};

// Edit Modal
const editModal = {
  currentTodo: null,
  init() {
    document.getElementById('btnSaveEdit').addEventListener('click', () => this.save());
    document.getElementById('btnCancelEdit').addEventListener('click', () => this.hide());
    document.getElementById('btnDeleteTodo').addEventListener('click', () => this.deleteTodo());
    document.getElementById('btnAddSubtask').addEventListener('click', () => this.addSubtask());
    document.getElementById('newSubtaskTitle').addEventListener('keydown', e => { if (e.key === 'Enter') this.addSubtask(); });
    document.getElementById('subtasksList').addEventListener('click', async e => {
      const item = e.target.closest('.subtask-item'); if (!item) return;
      if (e.target.classList.contains('subtask-checkbox')) await this.toggleSubtask(item.dataset.id);
      else if (e.target.classList.contains('btn-delete-subtask')) await this.deleteSubtask(item.dataset.id);
    });
    document.getElementById('editModal').addEventListener('click', e => { if (e.target.id === 'editModal') this.hide(); });
  },
  async show(id) {
    try { const d = await api.getTodo(id); this.currentTodo = d.todo; this.populate(); document.getElementById('editModal').style.display = 'flex'; } catch (err) { showToast(err.message, 'error'); }
  },
  hide() { document.getElementById('editModal').style.display = 'none'; this.currentTodo = null; },
  populate() {
    const t = this.currentTodo;
    document.getElementById('editTodoId').value = t.id;
    document.getElementById('editTitle').value = t.title;
    document.getElementById('editDescription').value = t.description || '';
    document.getElementById('editDueDate').value = t.due_date || '';
    document.getElementById('editReminder').value = t.reminder_time || '';
    document.getElementById('editPriority').value = t.priority;
    document.getElementById('editList').innerHTML = sidebar.lists.map(l => `<option value="${l.id}" ${l.id === t.list_id ? 'selected' : ''}>${l.name}</option>`).join('');
    this.renderSubtasks();
  },
  renderSubtasks() {
    const el = document.getElementById('subtasksList');
    if (!this.currentTodo.subtasks || !this.currentTodo.subtasks.length) { el.innerHTML = '<div style="color:var(--text-secondary);font-size:13px;">暂无子任务</div>'; return; }
    el.innerHTML = this.currentTodo.subtasks.map(s => `<div class="subtask-item ${s.is_completed ? 'completed' : ''}" data-id="${s.id}"><input type="checkbox" class="subtask-checkbox" ${s.is_completed ? 'checked' : ''}><span class="subtask-title">${this.esc(s.title)}</span><button class="btn-delete-subtask">×</button></div>`).join('');
  },
  async save() {
    const id = document.getElementById('editTodoId').value;
    const title = document.getElementById('editTitle').value.trim();
    if (!title) { showToast('请输入任务标题', 'error'); return; }
    try { await api.updateTodo(id, { title, description: document.getElementById('editDescription').value.trim(), due_date: document.getElementById('editDueDate').value || null, reminder_time: document.getElementById('editReminder').value || null, priority: parseInt(document.getElementById('editPriority').value), list_id: document.getElementById('editList').value }); this.hide(); todoList.load(); showToast('任务已更新', 'success'); } catch (err) { showToast(err.message, 'error'); }
  },
  async deleteTodo() {
    if (!confirm('确定删除此任务吗？')) return;
    try { await api.deleteTodo(this.currentTodo.id); this.hide(); todoList.load(); showToast('任务已删除', 'success'); } catch (err) { showToast(err.message, 'error'); }
  },
  async addSubtask() {
    const title = document.getElementById('newSubtaskTitle').value.trim(); if (!title) return;
    try { await api.addSubtask(this.currentTodo.id, { title }); const d = await api.getTodo(this.currentTodo.id); this.currentTodo = d.todo; this.renderSubtasks(); document.getElementById('newSubtaskTitle').value = ''; } catch (err) { showToast(err.message, 'error'); }
  },
  async toggleSubtask(subId) {
    try { await api.toggleSubtaskComplete(this.currentTodo.id, subId); const d = await api.getTodo(this.currentTodo.id); this.currentTodo = d.todo; this.renderSubtasks(); todoList.load(); } catch (err) { showToast(err.message, 'error'); }
  },
  async deleteSubtask(subId) {
    try { await api.deleteSubtask(this.currentTodo.id, subId); const d = await api.getTodo(this.currentTodo.id); this.currentTodo = d.todo; this.renderSubtasks(); todoList.load(); } catch (err) { showToast(err.message, 'error'); }
  },
  esc(t) { const d = document.createElement('div'); d.textContent = t; return d.textContent; }
};

// Helpers
function formatDate(date) {
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return `今天 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const tmr = new Date(now); tmr.setDate(tmr.getDate() + 1);
  if (date.toDateString() === tmr.toDateString()) return `明天 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const ytd = new Date(now); ytd.setDate(ytd.getDate() - 1);
  if (date.toDateString() === ytd.toDateString()) return `昨天 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${date.getMonth() + 1}/${date.getDate()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function pad(n) { return n.toString().padStart(2, '0'); }
function showToast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div'); t.className = `toast toast-${type}`; t.textContent = msg; c.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
