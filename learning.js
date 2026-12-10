/* 只在当前浏览器保存课程周次与复习标记。 */
(() => {
  const cards = window.KNOWLEDGE_CARDS;
  const ids = new Set(cards.map((card) => card.id));
  const storageKey = 'engpsy-xiaoke-learning-progress:v1';
  const dialog = document.getElementById('cards-dialog');
  const list = document.getElementById('cards-list');
  const resume = document.getElementById('resume-card');
  const summary = document.getElementById('learning-summary');
  const storageStatus = document.getElementById('learning-storage');
  const controls = new Map();
  let canPersist = true;

  function parseProgress(raw) {
    let data;
    try { data = JSON.parse(raw); } catch { data = null; }
    const parseIds = (value) => [...new Set(Array.isArray(value) ? value.filter((id) => ids.has(id)) : [])];
    return {
      lastWeek: ids.has(data?.lastWeek) ? data.lastWeek : null,
      seen: parseIds(data?.seen),
      reviewed: parseIds(data?.reviewed),
    };
  }

  function readProgress(fallback) {
    if (!canPersist) return fallback;
    try {
      return parseProgress(localStorage.getItem(storageKey));
    } catch {
      canPersist = false;
      return fallback;
    }
  }

  let progress = readProgress(parseProgress(null));

  function renderProgress() {
    const denominator = cards.length;
    summary.textContent = `已浏览 ${progress.seen.length}/${denominator} · 已复习 ${progress.reviewed.length}/${denominator}`;
    storageStatus.hidden = canPersist;
    resume.hidden = !progress.lastWeek;
    if (progress.lastWeek) resume.textContent = `继续 ${progress.lastWeek}`;
    for (const [id, { status, review }] of controls) {
      const done = progress.reviewed.includes(id);
      status.textContent = done ? '已复习' : progress.seen.includes(id) ? '已浏览' : '';
      review.setAttribute('aria-pressed', String(done));
    }
  }

  function updateProgress(change) {
    progress = readProgress(progress);
    change(progress);
    if (canPersist) {
      try { localStorage.setItem(storageKey, JSON.stringify(progress)); }
      catch { canPersist = false; }
    }
    renderProgress();
  }

  function rememberView(id) {
    if (progress.lastWeek === id && progress.seen.includes(id)) return;
    updateProgress((state) => {
      state.lastWeek = id;
      if (!state.seen.includes(id)) state.seen.push(id);
    });
  }

  function element(tag, text, className = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function makeCard(card) {
    const details = document.createElement('details');
    details.id = `card-${card.id}`;
    const heading = `${card.id} ${card.title}${card.id === 'W05' ? '（深挖）' : ''}`;
    const status = element('span', '', 'card-learning-state');
    const summary = element('summary', heading);
    summary.append(status);

    const claims = document.createElement('ul');
    for (const claim of card.claims) {
      const item = element('li', claim.text);
      item.append(window.makeCourseCitation(card.sourceFile, claim.pages));
      claims.append(item);
    }

    const block = element('div', '', 'card-example');
    block.append(
      element('strong', '教学案例'), element('p', card.example.scenario),
      element('p', card.example.reasoning), element('p', card.example.check),
    );

    const review = element('button', '标为已复习', 'quiet-button review-card');
    review.type = 'button';
    review.addEventListener('click', () => updateProgress((state) => {
      state.reviewed = state.reviewed.includes(card.id) ? state.reviewed.filter((id) => id !== card.id) : [...state.reviewed, card.id];
    }));
    controls.set(card.id, { status, review });
    details.addEventListener('toggle', () => {
      if (details.open) rememberView(card.id);
    });
    details.append(summary, element('p', card.sourceFile, 'card-source'), claims, block, review);
    return details;
  }

  for (const card of cards) list.append(makeCard(card));
  renderProgress();

  function openKnowledgeCards(id) {
    const selected = ids.has(id) ? document.getElementById(`card-${id}`) : null;
    if (selected) {
      selected.open = true;
      rememberView(id);
    }
    if (!dialog.open) dialog.showModal();
    if (selected) selected.scrollIntoView({ block: 'start' });
    else dialog.scrollTop = 0;
  }

  document.getElementById('browse-cards').addEventListener('click', () => openKnowledgeCards());
  resume.addEventListener('click', () => openKnowledgeCards(progress.lastWeek));
  window.addEventListener('storage', (event) => {
    if (!canPersist || (event.key !== storageKey && event.key !== null)) return;
    progress = parseProgress(event.newValue);
    renderProgress();
  });
  window.openKnowledgeCards = openKnowledgeCards;
})();
