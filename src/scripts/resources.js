class ResourceDirectory extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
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
          try { copied = document.execCommand('copy'); } catch { /* Manual selection remains available. */ }
          if (copied) { field.hidden = true; button.focus(); }
        }
        button.textContent = copied ? 'Link copied' : 'Select and copy the link below';
        this.querySelector('#copy-status').textContent = copied
          ? 'Copied the link to ' + entry.querySelector('.entry-title').textContent
          : 'Permalink selected. Use your browser’s Copy command.';
      });
    }

    if (panel) {
      panel.hidden = false;
      for (const entry of resources) addCopyControl(entry);
      search.addEventListener('input', filterResources);
      for (const button of subjects) {
        button.addEventListener('click', () => {
          category = button.dataset.subject;
          filterResources();
        });
      }
      reset.addEventListener('click', () => { clearFilters(); search.focus(); });
      filterResources();
    }

    window.addEventListener('hashchange', revealHash, {signal: this.controller.signal});
    revealHash();
  }

  disconnectedCallback() { this.controller?.abort(); }
}
customElements.define('resource-directory', ResourceDirectory);
