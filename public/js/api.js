const api = {
  async request(method, url, data = null) {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (data) {
      options.body = JSON.stringify(data);
    }

    const res = await fetch(url, options);
    if (res.status === 204) return null;

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || '请求失败');
    }
    return json;
  },

  // Lists
  getLists(includeArchived = false) {
    const qs = includeArchived ? '?include_archived=true' : '';
    return this.request('GET', `/api/lists${qs}`);
  },

  createList(data) {
    return this.request('POST', '/api/lists', data);
  },

  updateList(id, data) {
    return this.request('PUT', `/api/lists/${id}`, data);
  },

  deleteList(id) {
    return this.request('DELETE', `/api/lists/${id}`);
  },

  archiveList(id) {
    return this.request('POST', `/api/lists/${id}/archive`);
  },

  restoreList(id) {
    return this.request('POST', `/api/lists/${id}/restore`);
  },

  // Todos
  getTodos(params = {}) {
    // Filter out null/undefined/empty values
    const cleanParams = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined && value !== '') {
        cleanParams[key] = value;
      }
    }
    const qs = new URLSearchParams(cleanParams).toString();
    return this.request('GET', `/api/todos${qs ? '?' + qs : ''}`);
  },

  getTodo(id) {
    return this.request('GET', `/api/todos/${id}`);
  },

  createTodo(data) {
    return this.request('POST', '/api/todos', data);
  },

  updateTodo(id, data) {
    return this.request('PUT', `/api/todos/${id}`, data);
  },

  toggleComplete(id) {
    return this.request('PATCH', `/api/todos/${id}/complete`);
  },

  deleteTodo(id) {
    return this.request('DELETE', `/api/todos/${id}`);
  },

  getCalendarTodos(year, month) {
    return this.request('GET', `/api/todos/calendar?year=${year}&month=${month}`);
  },

  // Kanban
  getKanbanBoard(listId) {
    return this.request('GET', `/api/kanban/${listId}`);
  },

  saveKanbanConfig(listId, columns) {
    return this.request('PUT', `/api/kanban/${listId}`, { columns });
  },

  moveTodoToList(listId, todoId, columnId, columns) {
    return this.request('PATCH', `/api/kanban/${listId}/move`, { todoId, columnId, columns });
  },

  getKanbanTemplates() {
    return this.request('GET', '/api/kanban/templates');
  },

  // Subtasks
  addSubtask(todoId, data) {
    return this.request('POST', `/api/todos/${todoId}/subtasks`, data);
  },

  updateSubtask(todoId, subId, data) {
    return this.request('PUT', `/api/todos/${todoId}/subtasks/${subId}`, data);
  },

  toggleSubtaskComplete(todoId, subId) {
    return this.request('PATCH', `/api/todos/${todoId}/subtasks/${subId}/complete`);
  },

  deleteSubtask(todoId, subId) {
    return this.request('DELETE', `/api/todos/${todoId}/subtasks/${subId}`);
  }
};
