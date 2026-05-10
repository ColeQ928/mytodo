const sidebar = {
  lists: [],
  activeListId: 'inbox',

  init() {
    this.render();
    this.bindEvents();
  },

  async load() {
    const data = await api.getLists();
    this.lists = data.lists;
    this.render();
  },

  render() {
    const listEl = document.getElementById('listList');
    listEl.innerHTML = this.lists.map(list => `
      <li class="list-item ${list.id === this.activeListId ? 'active' : ''}" data-id="${list.id}">
        <span class="list-item-color" style="background: ${list.color}"></span>
        <span class="list-item-name">${this.escapeHtml(list.name)}</span>
      </li>
    `).join('');
  },

  bindEvents() {
    document.getElementById('listList').addEventListener('click', (e) => {
      const item = e.target.closest('.list-item');
      if (item) {
        this.activeListId = item.dataset.id;
        this.render();
        todoList.load();
        todoList.updateHeader();
      }
    });

    // Open settings modal for list management
    document.getElementById('btnManageLists')?.addEventListener('click', () => {
      settingsModal.show();
    });
  },

  getActiveList() {
    return this.lists.find(l => l.id === this.activeListId);
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.textContent;
  }
};
