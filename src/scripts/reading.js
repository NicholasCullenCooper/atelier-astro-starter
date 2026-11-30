import reading from '../data/reading.json';

class ReadingList extends HTMLElement {
  connectedCallback() {
    this._ac?.abort();
    const ac = new AbortController();
    this._ac = ac;
    const { signal } = ac;

    // ===== 1. VIEW MODE SWITCHER (List / Grid) =====
    const viewBtns = [...this.querySelectorAll('[data-lib-view]')];
    const panels = [...this.querySelectorAll('[data-panel]')];
    const applyView = (view, persist = true) => {
      const normalized = view === 'grid' || view === 'cards' ? 'grid' : 'list';
      this.dataset.view = normalized;
      viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.libView === normalized)));
      panels.forEach((p) => { p.hidden = p.dataset.panel !== normalized; });
      if (persist) {
        try { localStorage.setItem('atelier-reading-view', normalized); } catch {}
      }
    };
    const savedView = (() => { try { return localStorage.getItem('atelier-reading-view'); } catch { return null; } })();
    if (savedView) applyView(savedView, false);
    viewBtns.forEach((b) => b.addEventListener('click', () => applyView(b.dataset.libView || 'list', true), { signal }));

    // ===== 2. INSTANT FILTERING & "/" SEARCH SHORTCUT =====
    const searchInput = this.querySelector('#readingSearch');
    const yearSelect = this.querySelector('#readingYear');
    const essBtn = this.querySelector('#readingEssentialBtn');
    const typeBtns = [...this.querySelectorAll('[data-filter-type]')];
    const tagBtns = [...this.querySelectorAll('[data-filter-tag]')];
    const countEl = this.querySelector('#readingCount');
    const emptyEl = this.querySelector('#readingEmpty');
    const allItems = [...this.querySelectorAll('[data-entry-item]')];

    let activeType = 'all';
    let activeTag = 'all';
    let onlyEssential = false;

    const applyFilters = () => {
      const q = (searchInput?.value || '').trim().toLowerCase();
      const yr = yearSelect?.value || 'all';
      let visibleInList = 0;

      for (const el of allItems) {
        const matchType = activeType === 'all' || el.dataset.type === activeType;
        const elTags = (el.dataset.tags || '').split(',').filter(Boolean);
        const matchTag = activeTag === 'all' || elTags.includes(activeTag);
        const matchYear = yr === 'all' || el.dataset.year === yr;
        const matchEss = !onlyEssential || el.dataset.essential === 'true';
        const matchQ = !q || (el.dataset.search || '').includes(q);
        const show = matchType && matchTag && matchYear && matchEss && matchQ;
        el.hidden = !show;
        if (show && el.classList.contains('reading-row')) visibleInList++;
      }

      if (countEl) countEl.textContent = `${visibleInList} of ${reading.length}`;
      if (emptyEl) emptyEl.hidden = visibleInList > 0;
    };

    searchInput?.addEventListener('input', applyFilters, { signal });
    yearSelect?.addEventListener('change', applyFilters, { signal });
    essBtn?.addEventListener('click', () => {
      onlyEssential = !onlyEssential;
      essBtn.setAttribute('aria-pressed', String(onlyEssential));
      applyFilters();
    }, { signal });

    typeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        activeType = b.dataset.filterType || 'all';
        typeBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        applyFilters();
      }, { signal });
    });

    tagBtns.forEach((b) => {
      b.addEventListener('click', () => {
        activeTag = b.dataset.filterTag || 'all';
        tagBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        applyFilters();
      }, { signal });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog[open]')) return;
        e.preventDefault();
        searchInput?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchInput && searchInput.value) {
        searchInput.value = '';
        applyFilters();
      }
    }, { signal });

    // ===== 3. LOCALHOST INLINE COMMENT EDITOR & "+ ADD ENTRY" EXPORTER =====
    if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;

    const rootPath = location.pathname.replace(/(?:\/index\.html|\/+)$/, '');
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
    const status = this.querySelector('#readingStatus');
    const fields = reading.map(entry => {
      const row = this.querySelector('#' + CSS.escape(entry.id));
      return { entry, note: row?.querySelector('.reading-comment'), input: row?.querySelector('textarea') };
    }).filter((f) => f.note && f.input);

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
      if (status) status.textContent = msg;
    }

    function editing(active) {
      if (active) applyView('list', false);
      if (edit) edit.hidden = active;
      if (actions) actions.hidden = !active;
      for (const { note, input } of fields) {
        input.value = note.textContent;
        note.hidden = active;
        input.hidden = !active;
      }
      if (active) fields[0]?.input.focus();
      else edit?.focus();
    }

    if (edit) {
      edit.hidden = false;
      edit.addEventListener('click', () => { if (status) status.textContent = ''; editing(true); }, { signal });
    }
    this.querySelector('[data-cancel]')?.addEventListener('click', () => { if (status) status.textContent = ''; editing(false); }, { signal });
    editForm?.addEventListener('submit', event => {
      event.preventDefault();
      if (actions?.hidden) return;
      const notes = drafts();
      for (const { entry, input, note } of fields) {
        if (input.value.trim() !== note.textContent) notes[entry.id] = { original: entry.comment, text: input.value.trim() };
      }
      try { localStorage.setItem(storageKey, JSON.stringify(notes)); }
      catch { if (status) status.textContent = 'Browser storage is unavailable. Download the reading list to keep your edits.'; return; }
      for (const { note, input } of fields) note.textContent = input.value.trim();
      editing(false);
      if (status) status.textContent = 'Comments saved in this browser.';
    }, { signal });

    this.querySelector('[data-export]')?.addEventListener('click', () => {
      const entries = fields.map(({ entry, input }) => ({ ...entry, comment: input.value.trim() }));
      downloadReading(entries, 'Save reading.json in src/data/ to include these comments in the site.');
    }, { signal });

    const addBtn = this.querySelector('[data-add-reading]');
    const addForm = this.querySelector('.add-reading-form');
    const cancelAdd = this.querySelector('[data-cancel-add]');
    if (addBtn && addForm) {
      addBtn.hidden = false;
      const dateInput = addForm.querySelector('input[name="date"]');
      if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);

      addBtn.addEventListener('click', () => {
        if (status) status.textContent = '';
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
        const type = String(fd.get('type') || 'essay').trim();
        const entryStatus = String(fd.get('status') || 'finished').trim();
        const essential = fd.get('essential') === 'on';
        const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
        const quote = String(fd.get('quote') || '').trim();
        const comment = String(fd.get('comment') || '').trim();
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry';
        const newEntry = {
          id: `${slug}-${date.slice(0, 4)}`,
          date,
          title,
          url,
          author,
          type,
          status: entryStatus,
          essential,
          tags,
          quote,
          comment,
        };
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
