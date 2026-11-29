import resourcesData from '../data/resources.json';

class ResourceDirectory extends HTMLElement {
  connectedCallback() {
    this.controller?.abort();
    this.controller = new AbortController();
    const { signal } = this.controller;

    const panel = this.querySelector('.directory-tools');
    const resources = [...this.querySelectorAll('.resource')];
    const search = this.querySelector('#find');
    const subjects = [...this.querySelectorAll('[data-subject]')];
    const count = this.querySelector('#count');
    const reset = this.querySelector('#reset');
    const empty = this.querySelector('#no-matches');
    let category = 'All';

    function filterResources() {
      const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const entry of resources) {
        const text = [
          entry.dataset.category, entry.dataset.keywords || '',
          entry.querySelector('.entry-head').textContent, entry.querySelector('.resource-note p').textContent
        ].join(' ').toLowerCase();
        const fits = (category === 'All' || category === entry.dataset.category)
          && words.every(word => text.includes(word));
        entry.hidden = !fits;
        if (fits) shown++;
      }
      for (const button of subjects) button.setAttribute('aria-pressed', String(button.dataset.subject === category));
      count.textContent = shown + (shown === 1 ? ' resource' : ' resources');
      empty.hidden = shown > 0;
      reset.hidden = !words.length && category === 'All';
    }

    function clearFilters() {
      category = 'All';
      search.value = '';
      filterResources();
    }

    function revealHash() {
      const id = location.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target?.matches('.resource')) return;
      if (target.hidden) clearFilters();
      const disclosure = target.querySelector('details');
      if (disclosure) {
        disclosure.open = true;
        target.scrollIntoView({block: 'start'});
      }
    }

    const addCopyControl = (entry) => {
      const note = entry.querySelector('.resource-note');
      if (!note || note.querySelector('.copy-note')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'copy-note';
      button.textContent = 'Copy link to this note';
      note.append(button);
      button.addEventListener('click', async () => {
        const url = new URL(location.href);
        url.hash = entry.id;
        let copied = false;
        try {
          await navigator.clipboard.writeText(url.href);
          copied = true;
        } catch {
          let field = note.querySelector('.copy-manual');
          if (!field) {
            field = document.createElement('input');
            field.className = 'copy-manual';
            field.readOnly = true;
            field.setAttribute('aria-label', 'Permalink to this resource note');
            note.append(field);
          }
          field.hidden = false;
          field.value = url.href;
          field.focus();
          field.select();
          try { copied = document.execCommand('copy'); } catch {}
          if (copied) { field.hidden = true; button.focus(); }
        }
        button.textContent = copied ? 'Link copied' : 'Select and copy the link below';
        this.querySelector('#copy-status').textContent = copied
          ? 'Copied the link to ' + entry.querySelector('.entry-title').textContent
          : 'Permalink selected. Use your browser’s Copy command.';
      }, { signal });
    };

    if (panel) {
      panel.hidden = false;
      for (const entry of resources) addCopyControl(entry);
      search.addEventListener('input', filterResources, { signal });
      for (const button of subjects) {
        button.addEventListener('click', () => {
          category = button.dataset.subject;
          filterResources();
        }, { signal });
      }
      reset.addEventListener('click', () => { clearFilters(); search.focus(); }, { signal });
      filterResources();

      // "/" shortcut focuses resource filter search
      document.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog[open]')) return;
        e.preventDefault();
        search.focus();
      }, { signal });
    }

    // Localhost-only "+ Add resource" exporter
    if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
      const addBtn = document.querySelector('[data-add-resource]');
      const form = this.querySelector('.add-resource-form');
      const cancelBtn = this.querySelector('[data-cancel-add]');
      if (addBtn && form) {
        addBtn.hidden = false;
        addBtn.addEventListener('click', () => { form.hidden = !form.hidden; }, { signal });
        cancelBtn?.addEventListener('click', () => { form.hidden = true; }, { signal });
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const title = String(fd.get('title') || '').trim();
          const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'resource-' + Date.now();
          const entry = {
            id,
            category: String(fd.get('category') || 'Websites').trim(),
            title,
            provider: String(fd.get('provider') || '').trim(),
            url: String(fd.get('url') || '').trim(),
            keywords: '',
            note: String(fd.get('note') || '').trim(),
            cta: 'Open guide',
          };
          const updated = [entry, ...resourcesData];
          const blob = new Blob([JSON.stringify(updated, null, 2) + '\n'], { type: 'application/json' });
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = 'resources.json';
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 60000);
          form.reset();
          form.hidden = true;
        }, { signal });
      }
    }

    window.addEventListener('hashchange', revealHash, { signal });
    revealHash();
  }

  disconnectedCallback() { this.controller?.abort(); }
}

if (!customElements.get('resource-directory')) {
  customElements.define('resource-directory', ResourceDirectory);
}
