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

  async sync() {
    const btnSync = document.getElementById('btnSync');
    if (!btnSync) return;

    // 添加加载动画
    btnSync.classList.add('syncing');
    btnSync.style.opacity = '0.6';
    btnSync.disabled = true;

    try {
      // TODO: 实际的同步逻辑
      await new Promise(resolve => setTimeout(resolve, 1000)); // 模拟同步
      showToast('同步成功', 'success');
    } catch (err) {
      showToast('同步失败: ' + err.message, 'error');
    } finally {
      // 恢复按钮状态
      btnSync.classList.remove('syncing');
      btnSync.style.opacity = '1';
      btnSync.disabled = false;
    }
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
        // Reset view to list view
        document.getElementById('listView').style.display = 'block';
        document.getElementById('calendarView').style.display = 'none';
        document.getElementById('kanbanView').style.display = 'none';
        todoList.load();
        todoList.updateHeader();
      }
    });

    // Open settings modal for list management
    document.getElementById('btnManageLists')?.addEventListener('click', () => {
      settingsModal.show();
    });

    // Sync button
    document.getElementById('btnSync')?.addEventListener('click', () => {
      this.sync();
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
