const settingsModal = {
  init() {
    document.getElementById('btnSaveSettings').addEventListener('click', () => this.save());
    document.getElementById('btnCancelSettings').addEventListener('click', () => this.hide());
    document.getElementById('settingsModal').addEventListener('click', (e) => {
      if (e.target.id === 'settingsModal') this.hide();
    });

    // New list button
    document.getElementById('btnNewListInSettings')?.addEventListener('click', () => {
      listManager.startNewList();
    });
  },

  async show() {
    // Populate from current settings
    document.getElementById('settingAppTitle').value = settings.get('app.title') || 'MyTodo';
    document.getElementById('settingDefaultPriority').value = settings.get('todos.default_priority') || '1';
    document.getElementById('settingShowCompleted').checked = settings.isTrue('todos.show_completed');
    document.getElementById('settingListMax').value = settings.asNumber('lists.max_count', 50);

    // Load lists
    await listManager.load();

    document.getElementById('settingsModal').style.display = 'flex';
  },

  hide() {
    document.getElementById('settingsModal').style.display = 'none';
    listManager.editingId = null;
    listManager.creatingNew = false;
  },

  async save() {
    const title = document.getElementById('settingAppTitle').value.trim();
    const maxCount = parseInt(document.getElementById('settingListMax').value) || 50;

    try {
      await settings.updateMultiple({
        'app.title': title || 'MyTodo',
        'lists.max_count': maxCount,
        'todos.default_priority': document.getElementById('settingDefaultPriority').value,
        'todos.show_completed': document.getElementById('settingShowCompleted').checked ? 'true' : 'false'
      });

      // Apply title immediately
      document.title = settings.get('app.title');
      document.querySelector('.logo').textContent = settings.get('app.title');

      this.hide();
      showToast('设置已保存', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }
};
