import reading from '../data/reading.json';

class ReadingList extends HTMLElement {
  connectedCallback() {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
    this._ac?.abort();
    const ac = new AbortController();
    this._ac = ac;
    const { signal } = ac;

    const rootPath = location.pathname.replace(/(?:\/index\.html|\/+)$/, '');
    // Preserve drafts saved by the original standalone local preview.
    const storageKey = 'atelier-reading:' + rootPath + '/index.html';
    function drafts() {
      const read = path => {
        try { return JSON.parse(localStorage.getItem(path)) || {}; }
        catch { return {}; }
      };
      return { ...read('atelier-reading:' + rootPath + '/'), ...read(storageKey) };
    }

    const editForm = this.querySelector('.reading-edit-form');
    const edit = this.querySelector('[data-edit]');
    const actions = editForm?.querySelector('.edit-actions');
    const status = this.querySelector('[role=status]');
    const fields = reading.map(entry => {
      const row = this.querySelector('#' + CSS.escape(entry.id));
      return { entry, note: row.querySelector('p'), input: row.querySelector('textarea') };
    });

    const saved = drafts();
    for (const { entry, note } of fields) {
      const draft = saved[entry.id];
      if (draft?.original === entry.comment && typeof draft.text === 'string') note.textContent = draft.text;
    }

    function downloadReading(entries, msg) {
      const file = new Blob([JSON.stringify(entries, null, 2) + '\n'], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'reading.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      status.textContent = msg;
    }

    function editing(active) {
      edit.hidden = active;
      actions.hidden = !active;
      for (const { note, input } of fields) {
        input.value = note.textContent;
        note.hidden = active;
        input.hidden = !active;
      }
      if (active) fields[0]?.input.focus();
      else edit.focus();
    }

    edit.hidden = false;
    edit.addEventListener('click', () => { status.textContent = ''; editing(true); }, { signal });
    this.querySelector('[data-cancel]')?.addEventListener('click', () => { status.textContent = ''; editing(false); }, { signal });
    editForm?.addEventListener('submit', event => {
      event.preventDefault();
      if (actions.hidden) return;
      const notes = drafts();
      for (const { entry, input, note } of fields) {
        if (input.value.trim() !== note.textContent) notes[entry.id] = { original: entry.comment, text: input.value.trim() };
      }
      try { localStorage.setItem(storageKey, JSON.stringify(notes)); }
      catch { status.textContent = 'Browser storage is unavailable. Download the reading list to keep your edits.'; return; }
      for (const { note, input } of fields) note.textContent = input.value.trim();
      editing(false);
      status.textContent = 'Comments saved in this browser.';
    }, { signal });

    this.querySelector('[data-export]')?.addEventListener('click', () => {
      const entries = fields.map(({ entry, input }) => ({ ...entry, comment: input.value.trim() }));
      downloadReading(entries, 'Save reading.json in src/data/ to include these comments in the site.');
    }, { signal });

    // Localhost "+ Add entry" JSON exporter
    const addBtn = this.querySelector('[data-add-reading]');
    const addForm = this.querySelector('.add-reading-form');
    const cancelAdd = this.querySelector('[data-cancel-add]');
    if (addBtn && addForm) {
      addBtn.hidden = false;
      const dateInput = addForm.querySelector('input[name="date"]');
      if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);

      addBtn.addEventListener('click', () => {
        status.textContent = '';
        addForm.hidden = !addForm.hidden;
        if (!addForm.hidden) {
          if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);
          addForm.querySelector('input[name="title"]')?.focus();
        }
      }, { signal });

      cancelAdd?.addEventListener('click', () => {
        addForm.hidden = true;
        addBtn.focus();
      }, { signal });

      addForm.addEventListener('submit', event => {
        event.preventDefault();
        const fd = new FormData(addForm);
        const title = String(fd.get('title') || '').trim();
        const author = String(fd.get('author') || '').trim();
        const url = String(fd.get('url') || '').trim();
        const date = String(fd.get('date') || new Date().toISOString().slice(0, 10)).trim();
        const comment = String(fd.get('comment') || '').trim();
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry';
        const newEntry = { id: `${slug}-${date.slice(0, 4)}`, date, title, url, author, comment };
        const current = fields.map(({ entry, note }) => ({ ...entry, comment: note.textContent.trim() }));
        downloadReading([newEntry, ...current], `Downloaded reading.json with "${title}". Save it to src/data/reading.json.`);
        addForm.reset();
        if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
        addForm.hidden = true;
      }, { signal });
    }
  }

  disconnectedCallback() {
    this._ac?.abort();
  }
}

if (!customElements.get('reading-list')) {
  customElements.define('reading-list', ReadingList);
}
