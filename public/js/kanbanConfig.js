const kanbanConfig = {
  templates: {
    status: [
      { id: 'col_todo', name: '待办', filter_type: 'status', filter_value: 'active' },
      { id: 'col_done', name: '已完成', filter_type: 'status', filter_value: 'completed' }
    ],
    priority: [
      { id: 'col_urgent', name: '紧急', filter_type: 'priority', filter_value: 3 },
      { id: 'col_high', name: '高', filter_type: 'priority', filter_value: 2 },
      { id: 'col_medium', name: '中', filter_type: 'priority', filter_value: 1 },
      { id: 'col_low', name: '低', filter_type: 'priority', filter_value: 0 }
    ],
    custom: [
      { id: 'col1', name: '列1', filter_type: 'custom', filter_value: '' }
    ]
  },

  showTemplateSelector() {
    const modal = document.getElementById('kanbanConfigModal');
    if (!modal) return;

    modal.style.display = 'flex';
    document.getElementById('kanbanConfigContent').style.display = 'none';
    document.getElementById('kanbanTemplateSelect').style.display = 'block';

    // 绑定模板按钮事件
    document.querySelectorAll('.btn-template').forEach(btn => {
      btn.removeEventListener('click', this._handleTemplateClick);
      this._handleTemplateClick = () => this.selectTemplate(btn.dataset.template);
      btn.addEventListener('click', this._handleTemplateClick);
    });
  },

  show() {
    const modal = document.getElementById('kanbanConfigModal');
    if (!modal) return;

    modal.style.display = 'flex';
    document.getElementById('kanbanTemplateSelect').style.display = 'none';
    document.getElementById('kanbanConfigContent').style.display = 'block';

    this.renderColumns();
  },

  hide() {
    document.getElementById('kanbanConfigModal').style.display = 'none';
    // 清理事件监听器
    document.removeEventListener('keydown', this._handleEscapeKey);
    document.getElementById('kanbanConfigModal')?.removeEventListener('click', this._handleOverlayClick);
  },

  init() {
    // 点击遮罩层关闭
    document.getElementById('kanbanConfigModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'kanbanConfigModal') {
        this.hide();
      }
    });

    // ESC 键关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const modal = document.getElementById('kanbanConfigModal');
        if (modal && modal.style.display === 'flex') {
          this.hide();
        }
      }
    });
  },

  renderColumns() {
    const container = document.getElementById('kanbanColumnsList');
    if (!container || !kanban.config) return;

    let html = '';
    kanban.config.columns.forEach((col, index) => {
      html += `<div class="kanban-config-column" data-col-index="${index}">`;
      html += `<input type="text" class="kanban-config-input" value="${this.esc(col.name)}" data-col-name="${index}">`;
      html += `<button class="btn-delete-column" data-col-delete="${index}">×</button>`;
      html += `</div>`;
    });

    container.innerHTML = html;

    // Bind events
    container.querySelectorAll('.btn-delete-column').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.dataset.colDelete);
        kanban.config.columns.splice(index, 1);
        this.renderColumns();
      });
    });

    container.querySelectorAll('.kanban-config-input').forEach(input => {
      input.addEventListener('change', () => {
        const index = parseInt(input.dataset.colName);
        kanban.config.columns[index].name = input.value;
      });
    });

    document.getElementById('btnAddColumn')?.addEventListener('click', () => {
      kanban.config.columns.push({
        id: 'col_' + Date.now(),
        name: `列${kanban.config.columns.length + 1}`,
        filter_type: 'custom',
        filter_value: ''
      });
      this.renderColumns();
    });
  },

  async selectTemplate(templateType) {
    const columns = JSON.parse(JSON.stringify(this.templates[templateType]));
    await this.save(columns);
  },

  async save(columns) {
    try {
      await api.saveKanbanConfig(kanban.listId, columns);
      this.hide();
      await kanban.load();
      showToast('看板配置已保存', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  },

  async saveCurrent() {
    await this.save(kanban.config.columns);
  },

  esc(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.textContent;
  }
};
