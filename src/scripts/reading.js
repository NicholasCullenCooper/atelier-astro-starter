import reading from '../data/reading.json';

class ReadingList extends HTMLElement {
  connectedCallback() {
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
    const rootPath = location.pathname.replace(/(?:\/index\.html|\/+)$/, '');
    // Preserve drafts saved by the original standalone local preview.
    const storageKey = 'atelier-reading:' + rootPath + '/index.html';
    function drafts() {
      const read = path => {
        try { return JSON.parse(localStorage.getItem(path)) || {}; }
        catch { return {}; }
      };
      return {...read('atelier-reading:' + rootPath + '/'), ...read(storageKey)};
    }

    const edit = this.querySelector('[data-edit]');
    const actions = this.querySelector('.edit-actions');
    const status = this.querySelector('[role=status]');
    const fields = reading.map(entry => {
      const row = this.querySelector('#' + CSS.escape(entry.id));
      return {entry, note: row.querySelector('p'), input: row.querySelector('textarea')};
    });
    const saved = drafts();
    for (const {entry, note} of fields) {
      const draft = saved[entry.id];
      if (draft?.original === entry.comment && typeof draft.text === 'string') note.textContent = draft.text;
    }
    function editing(active) {
      edit.hidden = active;
      actions.hidden = !active;
      for (const {note, input} of fields) {
        input.value = note.textContent;
        note.hidden = active;
        input.hidden = !active;
      }
      if (active) fields[0]?.input.focus();
      else edit.focus();
    }
    edit.hidden = false;
    edit.addEventListener('click', () => { status.textContent = ''; editing(true); });
    this.querySelector('[data-cancel]').addEventListener('click', () => { status.textContent = ''; editing(false); });
    this.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      if (actions.hidden) return;
      const notes = drafts();
      for (const {entry, input, note} of fields) {
        if (input.value.trim() !== note.textContent) notes[entry.id] = {original: entry.comment, text: input.value.trim()};
      }
      try { localStorage.setItem(storageKey, JSON.stringify(notes)); }
      catch { status.textContent = 'Browser storage is unavailable. Download the reading list to keep your edits.'; return; }
      for (const {note, input} of fields) note.textContent = input.value.trim();
      editing(false);
      status.textContent = 'Comments saved in this browser.';
    });
    this.querySelector('[data-export]').addEventListener('click', () => {
      const entries = fields.map(({entry, input}) => ({...entry, comment: input.value.trim()}));
      const file = new Blob([JSON.stringify(entries, null, 2) + '\n'], {type: 'application/json'});
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = 'reading.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      status.textContent = 'Save reading.json in src/data/ to include these comments in the site.';
    });
  }
}
customElements.define('reading-list', ReadingList);
