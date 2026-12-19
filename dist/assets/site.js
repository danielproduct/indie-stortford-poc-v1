import { filterBusinesses, parseState, stateToSearch, isPostcodeQuery } from './discovery.mjs';

const directory = document.querySelector('[data-directory]');
if (directory) {
  performance.mark('di:enhancement-start');
  try {
    const rows = JSON.parse(document.getElementById('directory-data').textContent);
    if (!Array.isArray(rows) || !rows.length) throw new Error('Missing directory data');
    const form = document.getElementById('discovery-form');
    const search = document.getElementById('directory-search');
    const category = document.getElementById('category-filter');
    const list = document.getElementById('business-list');
    const cards = new Map([...list.querySelectorAll('[data-business-id]')].map(card => [Number(card.dataset.businessId), card]));
    const canonicalCards = [...cards.values()];
    let renderedOrder = canonicalCards.map(card => card.dataset.businessId).join(',');
    const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
    const setHidden = (node, value) => { if (node.hidden !== value) node.hidden = value; };
    const pins = [...document.querySelectorAll('[data-map-business-id]')];
    const counter = document.getElementById('result-count');
    const showing = document.getElementById('showing-count');
    const more = document.getElementById('show-more');
    const empty = document.getElementById('empty-state');
    const notice = document.getElementById('filter-notice');
    const emptyMessage = document.getElementById('empty-message');
    const BATCH = 12;
    let state = parseState(window.location.search);
    let visibleLimit = BATCH;
    let matched = [];
    let editingSearch = false;

    const track = (name, params) => window.DIAnalytics?.track(name, params);
    const searchMetrics = () => ({resultCount:matched.length,searchType:!state.q ? 'empty' : isPostcodeQuery(state.q) ? 'postcode' : 'keyword'});
    const selectedRadio = name => form.querySelector('input[name="' + name + '"]:checked')?.value || 'all';
    const setRadio = (name, value) => {
      for (const input of form.querySelectorAll('input[name="' + name + '"]')) input.checked = input.value === value;
    };
    function restoreInputs() {
      search.value = state.q;
      category.value = state.category;
      setRadio('independence', state.independence);
      setRadio('verification', state.verification);
    }
    function readInputs() {
      return parseState(new URLSearchParams({
        q: search.value,
        category: category.value,
        independence: selectedRadio('independence'),
        verification: selectedRadio('verification')
      }));
    }
    function syncUrl(mode, keepHash = false) {
      if (!mode) return;
      const url = window.location.pathname + stateToSearch(state) + (keepHash ? window.location.hash : '');
      const current = window.location.pathname + window.location.search + window.location.hash;
      if (mode === 'replace') {
        if (url !== current) {
          // Preserve the prior committed state, then update this one draft entry.
          window.history[editingSearch ? 'replaceState' : 'pushState'](null, '', url);
          editingSearch = true;
        }
      } else {
        if (url !== current) window.history[editingSearch ? 'replaceState' : 'pushState'](null, '', url);
        // Submit/filter/reset commits the current edit session without a duplicate entry.
        editingSearch = false;
      }
    }
    function render() {
      const filtered = filterBusinesses(rows, state);
      matched = filtered.results;
      const matchedIds = new Set(matched.map(row => row.id));
      const visibleIds = new Set(matched.slice(0, visibleLimit).map(row => row.id));
      for (const [id, card] of cards) setHidden(card, !visibleIds.has(id));
      // Keep every original card exactly once; only move nodes when the order changes.
      const orderedCards = matched.map(row => cards.get(row.id)).filter(Boolean)
        .concat(canonicalCards.filter(card => !matchedIds.has(Number(card.dataset.businessId))));
      const nextOrder = orderedCards.map(card => card.dataset.businessId).join(',');
      if (nextOrder !== renderedOrder) {
        const fragment = document.createDocumentFragment();
        for (const card of orderedCards) fragment.append(card);
        list.replaceChildren(fragment);
        renderedOrder = nextOrder;
      }
      for (const pin of pins) setHidden(pin, !matchedIds.has(Number(pin.dataset.mapBusinessId)));
      for (const chip of form.querySelectorAll('[data-category]')) {
        const pressed = String(chip.dataset.category === state.category);
        if (chip.getAttribute('aria-pressed') !== pressed) chip.setAttribute('aria-pressed', pressed);
      }
      setText(counter, matched.length + (matched.length === 1 ? ' place' : ' places'));
      const visible = Math.min(visibleLimit, matched.length);
      setText(showing, matched.length ? 'Showing ' + visible + ' of ' + matched.length + (matched.length === 1 ? ' place' : ' places') : 'No matching places');
      setHidden(more, visible >= matched.length);
      setText(more, 'Show ' + Math.min(BATCH, Math.max(0, matched.length - visible)) + ' more places');
      setHidden(empty, matched.length !== 0);
      setText(emptyMessage, filtered.postcode
        ? 'Postcode lookup is not available yet. Browse ' + directory.dataset.locationName + ' or clear your search.'
        : 'Try another name or keyword, or clear your filters to explore all places.');
      setText(notice, filtered.issues.join(' '));
      setHidden(notice, !filtered.issues.length);
    }
    function apply(mode = 'replace') {
      state = readInputs();
      visibleLimit = BATCH;
      render();
      syncUrl(mode);
    }
    function clearFilters() {
      state = parseState('');
      restoreInputs();
      visibleLimit = BATCH;
      render();
      syncUrl('push');
      search.focus();
    }
    function revealCard(id, scroll = false) {
      const index = matched.findIndex(row => row.id === id);
      const card = cards.get(id);
      if (index < 0 || !card) return;
      visibleLimit = Math.max(visibleLimit, Math.ceil((index + 1) / BATCH) * BATCH);
      render();
      const disclosure = card.querySelector('.business-disclosure');
      if (disclosure) disclosure.open = true;
      if (scroll) {
        card.scrollIntoView({ block: 'start' });
        card.focus({ preventScroll: true });
      }
    }
    function revealHash() {
      const hash = window.location.hash.match(/^#business-(\d+)$/);
      if (!hash) return;
      const target = document.getElementById(hash[0].slice(1))?.closest('[data-business-id]');
      if (!target) return;
      const id = Number(target.dataset.businessId);
      if (!matched.some(row => row.id === id)) {
        state = parseState('');
        restoreInputs();
        render();
        history.replaceState(null, '', location.pathname + hash[0]);
      }
      revealCard(id, true);
    }

    // Only offer categories with records; the full original data remains preserved.
    for (const option of category.options) {
      if (option.value !== 'all' && !rows.some(row => row.categoryIds.includes(option.value))) option.disabled = true;
    }
    for (const chip of form.querySelectorAll('[data-category]')) {
      const id = chip.dataset.category;
      if (id !== 'all' && !rows.some(row => row.categoryIds.includes(id))) chip.hidden = true;
      chip.addEventListener('click', () => { category.value = id; apply('push'); track('category_select', {categoryId:state.category}); if (!matched.length) track('no_results', searchMetrics()); });
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const filters = document.getElementById('more-filters');
      const fromFilters = filters.contains(document.activeElement);
      apply('push');
      track('search_submit', searchMetrics());
      if (!matched.length) track('no_results', searchMetrics());
      filters.open = false;
      if (fromFilters) document.getElementById('results-heading').focus();
    });
    search.addEventListener('input', () => apply('replace'));
    category.addEventListener('change', () => { apply('push'); track('category_select', {categoryId:state.category}); if (!matched.length) track('no_results', searchMetrics()); });
    for (const radio of form.querySelectorAll('input[type=radio]')) radio.addEventListener('change', () => apply('push'));
    for (const button of document.querySelectorAll('[data-clear-filters]')) button.addEventListener('click', clearFilters);
    more.addEventListener('click', () => {
      const nextId = matched[visibleLimit]?.id;
      visibleLimit += BATCH;
      render();
      const nextCard = cards.get(nextId);
      if (nextCard) nextCard.focus();
    });
    for (const pin of pins) pin.addEventListener('click', () => revealCard(Number(pin.dataset.mapBusinessId), true));
    window.addEventListener('popstate', () => {
      editingSearch = false;
      state = parseState(window.location.search);
      restoreInputs();
      visibleLimit = BATCH;
      render();
      revealHash();
    });
    window.addEventListener('hashchange', () => { editingSearch = false; revealHash(); });
    restoreInputs();
    directory.classList.add('enhanced');
    render();
    revealHash();
    performance.measure('di:enhancement', 'di:enhancement-start');
  } catch {
    const failure = document.getElementById('directory-failure');
    if (failure) failure.hidden = false;
    // Leave the initial crawlable directory intact when enhancement is unavailable.
    directory.classList.remove('enhanced');
    document.documentElement.classList.remove('di-js');
    for (const card of directory.querySelectorAll('[data-business-id]')) card.hidden = false;
  }
}
