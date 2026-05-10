const listManager = {
  lists: [],
  archivedLists: [],
  editingId: null,
  creatingNew: false,

  async load() {
    const data = await api.getLists(true);
    this.lists = data.lists.filter(l => !l.is_archived);
    this.archivedLists = data.lists.filter(l => l.is_archived);
    this.render();
    this.renderArchived();
  },

  render() {
    const container = document.getElementById('activeListsList');
    if (!container) return;

    let html = this.lists.map(list => {
      if (this.editingId === list.id) {
        return this.renderEditRow(list);
      }
      return this.renderRow(list, false);
    }).join('');

    if (this.creatingNew) {
      html += this.renderNewRow();
    }

    container.innerHTML = html;
    this.bindListEvents();
  },

  renderArchived() {
    const container = document.getElementById('archivedListsList');
    if (!container) return;

    if (this.archivedLists.length === 0) {
      container.innerHTML = '<div class="empty-lists-msg">暂无归档清单</div>';
      return;
    }

    container.innerHTML = this.archivedLists.map(list => this.renderRow(list, true)).join('');
    this.bindArchivedEvents();
  },

  renderRow(list, isArchived) {
    const archiveBtn = isArchived
      ? `<button class="btn-restore" data-id="${list.id}" title="恢复">恢复</button>`
      : `<button class="btn-archive" data-id="${list.id}" title="归档">归档</button>`;

    const deleteBtn = isArchived
      ? `<button class="btn-delete-list" data-id="${list.id}" title="彻底删除">删除</button>`
      : '';

    const editBtn = isArchived ? '' : `<button class="btn-edit" data-id="${list.id}" title="编辑">编辑</button>`;

    return `
      <div class="list-row" data-id="${list.id}">
        <span class="list-row-color" style="background: ${list.color}"></span>
        <span class="list-row-name">${this.escapeHtml(list.name)}</span>
        ${list.id === 'inbox' ? '<span class="list-badge">默认</span>' : ''}
        <div class="list-row-actions">
          ${editBtn}${archiveBtn}${deleteBtn}
        </div>
      </div>
    `;
  },

  renderEditRow(list) {
    return `
      <div class="list-row list-row-editing" data-id="${list.id}">
        <span class="list-row-color" style="background: ${list.color}"></span>
        <input type="text" class="list-row-input" id="editListName" value="${this.escapeHtml(list.name)}" placeholder="清单名称">
        <input type="color" class="list-row-color-input" id="editListColor" value="${list.color}">
        <button class="btn-save-list" data-id="${list.id}">保存</button>
        <button class="btn-cancel-edit" data-id="${list.id}">取消</button>
      </div>
    `;
  },

  renderNewRow() {
    return `
      <div class="list-row list-row-editing">
        <span class="list-row-color" style="background: #4A90D9"></span>
        <input type="text" class="list-row-input" id="newListName" placeholder="清单名称">
        <input type="color" class="list-row-color-input" id="newListColor" value="#4A90D9">
        <button class="btn-confirm-new">创建</button>
        <button class="btn-cancel-new">取消</button>
      </div>
    `;
  },

  bindListEvents() {
    // Edit buttons
    document.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        this.editingId = e.target.dataset.id;
        this.render();
        setTimeout(() => document.getElementById('editListName')?.focus(), 0);
      });
    });

    // Archive buttons
    document.querySelectorAll('.btn-archive').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.dataset.id;
        if (!confirm('确定要归档此清单吗？清单内的任务将保留。')) return;
        try {
          await api.archiveList(id);
          showToast('清单已归档', 'success');
          await this.load();
          // Notify sidebar to refresh
          window.dispatchEvent(new CustomEvent('listsChanged'));
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Save edit
    document.querySelectorAll('.btn-save-list').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.dataset.id;
        const name = document.getElementById('editListName').value.trim();
        const color = document.getElementById('editListColor').value;
        if (!name) {
          showToast('清单名称不能为空', 'error');
          return;
        }
        try {
          await api.updateList(id, { name, color });
          showToast('清单已更新', 'success');
          this.editingId = null;
          await this.load();
          window.dispatchEvent(new CustomEvent('listsChanged'));
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Cancel edit
    document.querySelectorAll('.btn-cancel-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        this.editingId = null;
        this.render();
      });
    });

    // Enter key to save edit
    document.getElementById('editListName')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        document.querySelector('.btn-save-list')?.click();
      }
      if (e.key === 'Escape') {
        this.editingId = null;
        this.render();
      }
    });
  },

  bindArchivedEvents() {
    // Restore buttons
    document.querySelectorAll('.btn-restore').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.dataset.id;
        try {
          await api.restoreList(id);
          showToast('清单已恢复', 'success');
          await this.load();
          window.dispatchEvent(new CustomEvent('listsChanged'));
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });

    // Delete buttons
    document.querySelectorAll('.btn-delete-list').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.dataset.id;
        if (!confirm('确定要彻底删除此清单及其所有任务吗？此操作不可恢复。')) return;
        try {
          await api.deleteList(id);
          showToast('清单已删除', 'success');
          await this.load();
          window.dispatchEvent(new CustomEvent('listsChanged'));
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  },

  startNewList() {
    this.creatingNew = true;
    this.render();
    setTimeout(() => document.getElementById('newListName')?.focus(), 0);

    // Bind new list events
    document.querySelector('.btn-confirm-new')?.addEventListener('click', async () => {
      const name = document.getElementById('newListName').value.trim();
      const color = document.getElementById('newListColor').value;
      if (!name) {
        showToast('清单名称不能为空', 'error');
        return;
      }
      try {
        await api.createList({ name, color });
        showToast('清单创建成功', 'success');
        this.creatingNew = false;
        await this.load();
        // 触发侧边栏刷新
        window.dispatchEvent(new CustomEvent('listsChanged'));
        // 重新加载侧边栏
        if (typeof sidebar !== 'undefined' && sidebar.load) {
          await sidebar.load();
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    document.querySelector('.btn-cancel-new')?.addEventListener('click', () => {
      this.creatingNew = false;
      this.render();
    });

    document.getElementById('newListName')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        document.querySelector('.btn-confirm-new')?.click();
      }
      if (e.key === 'Escape') {
        this.creatingNew = false;
        this.render();
      }
    });
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.textContent;
  }
};
