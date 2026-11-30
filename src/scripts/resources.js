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
    const typeBtns = [...this.querySelectorAll('[data-type]')];
    const tagBtns = [...this.querySelectorAll('[data-tag]')];
    const essToggle = this.querySelector('[data-essential-toggle]');
    const viewBtns = [...this.querySelectorAll('[data-view-btn]')];
    const count = this.querySelector('#count');
    const reset = this.querySelector('#reset');
    const empty = this.querySelector('#no-matches');
    const statusEl = this.querySelector('#copy-status');

    let category = 'All';
    let format = 'All';
    let activeTag = '';
    let essentialsOnly = false;

    const setView = (view) => {
      this.dataset.view = view;
      viewBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.viewBtn === view)));
      try { localStorage.setItem('atelier-resources-view', view); } catch {}
    };

    try {
      const savedView = localStorage.getItem('atelier-resources-view');
      if (savedView === 'grid' || savedView === 'list') setView(savedView);
    } catch {}

    viewBtns.forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.viewBtn || 'list'), { signal });
    });

    const filterResources = () => {
      const words = (search?.value || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const entry of resources) {
        const entryTags = (entry.dataset.tags || '').split(',').filter(Boolean);
        const text = [
          entry.dataset.category,
          entry.dataset.type,
          entry.dataset.tags,
          entry.querySelector('.entry-title')?.textContent,
          entry.querySelector('.badge-provider')?.textContent,
          entry.querySelector('.resource-summary')?.textContent,
          entry.querySelector('code')?.textContent,
        ].join(' ').toLowerCase();

        const fitsCat = category === 'All' || entry.dataset.category === category;
        const fitsType = format === 'All' || entry.dataset.type === format;
        const fitsTag = !activeTag || entryTags.includes(activeTag);
        const fitsEss = !essentialsOnly || entry.dataset.essential === 'true';
        const fitsWords = words.every((w) => text.includes(w));

        const visible = fitsCat && fitsType && fitsTag && fitsEss && fitsWords;
        entry.hidden = !visible;
        if (visible) shown++;
      }

      subjects.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.subject === category)));
      typeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === format)));
      tagBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tag === activeTag)));
      essToggle?.setAttribute('aria-pressed', String(essentialsOnly));

      if (count) count.textContent = shown + (shown === 1 ? ' resource' : ' resources');
      if (empty) empty.hidden = shown > 0;
      if (reset) reset.hidden = !words.length && category === 'All' && format === 'All' && !activeTag && !essentialsOnly;
    };

    const clearFilters = () => {
      category = 'All';
      format = 'All';
      activeTag = '';
      essentialsOnly = false;
      if (search) search.value = '';
      filterResources();
    };

    const revealHash = () => {
      const id = location.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target?.matches('.resource')) return;
      if (target.hidden) clearFilters();
      target.scrollIntoView({ block: 'start' });
    };

    // One-click copy for CLI/config snippets
    this.querySelectorAll('.copy-snippet').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const snippet = btn.dataset.snippet || '';
        if (!snippet) return;
        try {
          await navigator.clipboard.writeText(snippet);
          const orig = btn.textContent;
          btn.textContent = 'Copied';
          if (statusEl) statusEl.textContent = `Copied snippet: ${snippet}`;
          setTimeout(() => { btn.textContent = orig; }, 1400);
        } catch {}
      }, { signal });
    });

    // Permalink copy
    this.querySelectorAll('[data-permalink]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.permalink;
        if (!id) return;
        const url = new URL(location.href);
        url.hash = id;
        try {
          await navigator.clipboard.writeText(url.href);
          btn.textContent = 'Link copied';
          if (statusEl) statusEl.textContent = `Copied permalink for ${id}`;
          setTimeout(() => { btn.textContent = 'Copy link'; }, 1400);
        } catch {}
      }, { signal });
    });

    if (panel) {
      panel.hidden = false;
      search?.addEventListener('input', filterResources, { signal });
      subjects.forEach((b) => b.addEventListener('click', () => { category = b.dataset.subject || 'All'; filterResources(); }, { signal }));
      typeBtns.forEach((b) => b.addEventListener('click', () => { format = b.dataset.type || 'All'; filterResources(); }, { signal }));
      tagBtns.forEach((b) => b.addEventListener('click', () => {
        const t = b.dataset.tag || '';
        activeTag = activeTag === t ? '' : t;
        filterResources();
      }, { signal }));
      essToggle?.addEventListener('click', () => { essentialsOnly = !essentialsOnly; filterResources(); }, { signal });
      reset?.addEventListener('click', () => { clearFilters(); search?.focus(); }, { signal });
      filterResources();

      document.addEventListener('keydown', (e) => {
        if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.target instanceof Element && e.target.closest('input, textarea, select, dialog[open]')) return;
        e.preventDefault();
        search?.focus();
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
          const tags = String(fd.get('tags') || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          const entry = {
            id,
            category: String(fd.get('category') || 'Websites').trim(),
            type: String(fd.get('type') || 'Guide').trim(),
            pricing: String(fd.get('pricing') || 'OSS / Free').trim(),
            essential: fd.get('essential') === 'on',
            title,
            provider: String(fd.get('provider') || '').trim(),
            url: String(fd.get('url') || '').trim(),
            tags,
            snippet: String(fd.get('snippet') || '').trim(),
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
