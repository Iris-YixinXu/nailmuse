import { aliases, conflicts, exclusions, makePrompts, rankReferences, references, samples, suggestLocally } from './design.mjs';
import { guide, inspirationLinks } from './knowledge.mjs';
import { applyBrief, buildSheet, createStudio, fingerLabel, loadLocal, loadPhoto, saveLocal } from './studio.mjs';
import { imageURL, staticSite } from './runtime.mjs';
import { installMotion } from './motion.mjs';

const icons = {
  sparkles: '<path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2ZM19 2v4m-2-2h4M5 18v4m-2-2h4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 1 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/>',
  wand: '<path d="m3 19 11-11 3 3L6 22l-3-3ZM12 10l3 3M18 2v4m-2-2h4M21 8v4m-2-2h4M7 3v4M5 5h4"/>',
  document: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Zm0 0v6h6M8 13h8m-8 4h8"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  'arrow-right': '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  shuffle: '<path d="M3 6h3c4 0 6 12 11 12h4m-4-4 4 4-4 4M3 18h3c1 0 2-1 3-3m4-6c1-2 2-3 4-3h4m-4-4 4 4-4 4"/>',
  external: '<path d="M13 5h6v6m0-6-9 9m8-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  brush: '<path d="M14 7c4-5 7-5 8-4s1 4-4 8l-6 5-4-4 6-5ZM8 12c-3 0-5 2-5 5 0 2-1 3-2 4 6 1 10-1 11-5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

function decorate(element) {
  const name = element.dataset.icon;
  element.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
}

document.querySelectorAll('[data-icon]').forEach(decorate);
const showMotionNotice = installMotion();

const $ = id => document.getElementById(id);
const noServer = { ai: false, xhs: false };
const config = staticSite ? Promise.resolve(noServer) : fetch('/api/config').then(result => result.json()).catch(() => noServer);
config.then(settings => { $('service-status').textContent = settings.ai ? 'AI 功能已配置' : '本地灵感模式'; });
if (staticSite) {
  $('account-button').hidden = true;
  $('management-link').hidden = true;
  $('draw-mode').replaceChildren(new Option('十指甲片平铺', 'layout'));
}
const placeholder = '偏日常的浅紫色猫眼美甲，光带柔和，底色通透。';
let state = { idea: samples[0], base: placeholder, tags: ['浅紫色', '猫眼', '细闪', '杏仁甲', '短甲', '日常通勤', '通透感', '方圆甲', '渐变', '银箔', '极简', '珍珠光'], selected: ['浅紫色', '猫眼', '细闪'], mode: 'example' };
state = { rejected: [], ...state, ...loadLocal('intent', {}) };
let saved = readFavorites();
let sampleIndex = 0;
let revision = 0;
let promptType = 'retrieval';
let pendingPhoto = '';
let currentGallery = [];
let profile = loadLocal('profile', { enabled: false, notes: '' });
const feedback = new Map(loadLocal('image-feedback', []));
const studio = createStudio({ status: message, getPreferences: () => ({ ...state, fused: fusion().flatMap(part => part.kept) }) });
state.rejected = [...new Set([...state.rejected, ...studio.sharedExclusions])];
if (state.mode !== 'example') $('idea-input').value = state.idea;

function readFavorites() {
  try {
    const items = JSON.parse(localStorage.getItem('nail-atelier-favorites') || '[]');
    return new Map(items.map(item => [item.id, item]));
  } catch { return new Map(); }
}

function icon(name) {
  const span = document.createElement('span');
  span.dataset.icon = name;
  decorate(span);
  return span;
}

function stage(name) {
  document.querySelectorAll('[data-stage]').forEach(link => link.classList.toggle('is-active', link.dataset.stage === name));
  document.querySelectorAll('[data-nav]').forEach(link => link.classList.toggle('current', link.dataset.nav === (['references', 'profile', 'guide', 'paint'].includes(name) ? name : 'top')));
}

document.querySelectorAll('[data-stage], [data-nav]').forEach(link => link.addEventListener('click', () => stage(link.dataset.stage || link.dataset.nav)));

for (const prefix of ['idea', 'custom']) {
  const input = $(`${prefix}-input`);
  input.addEventListener('input', () => { $(`${prefix}-count`).textContent = `${input.value.length} / ${input.maxLength}`; });
  input.dispatchEvent(new Event('input'));
}

function message(id, text = '') {
  const element = $(id);
  element.hidden = !text;
  element.textContent = text;
  showMotionNotice(id, text);
}

function busy(id, label) {
  const button = $(id);
  button.disabled = Boolean(label);
  const text = button.children[1];
  text.dataset.default ||= text.textContent;
  text.textContent = label || text.dataset.default;
}

async function api(path, data) {
  const response = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

function updatePrompt() {
  $('selection-count').textContent = `喜欢 ${state.selected.length} · 排除 ${state.rejected.length}`;
  $('prompt-label').textContent = { example: '灵感示例', ai: 'AI 设计提示词', local: '本地设计提示词' }[state.mode];
  const prompts = makePrompts(state, fusion());
  $('prompt-text').textContent = prompts[promptType];
  $('xhs-link').href = `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(prompts.search)}&source=web_search_result_notes`;
  const clash = conflicts(state.selected);
  message('conflict-message', clash.length ? `存在冲突：${clash.map(group => group.join(' / ')).join('、')}。请保留你更想要的选项。` : '');
  saveLocal('intent', state);
}

document.querySelectorAll('[data-prompt]').forEach(button => button.onclick = () => {
  promptType = button.dataset.prompt;
  document.querySelectorAll('[data-prompt]').forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
  updatePrompt();
});

function makeChip(tag, status, click) {
  const chip = document.createElement('button');
  chip.className = 'chip'; chip.type = 'button';
  chip.dataset.status = status;
  chip.setAttribute('aria-label', `${tag} · ${{ preferred: '喜欢', rejected: '排除', neutral: '待定' }[status]}`);
  chip.setAttribute('aria-pressed', String(status === 'preferred'));
  chip.append(icon({ preferred: 'check', rejected: 'close', neutral: 'plus' }[status]), document.createTextNode(tag));
  chip.onclick = click;
  return chip;
}

function renderKeywords() {
  $('chip-list').replaceChildren(...state.tags.map((tag, index) => {
    const preference = state.selected.includes(tag) ? 'preferred' : state.rejected.includes(tag) ? 'rejected' : 'neutral';
    return makeChip(tag, preference, () => {
      state.selected = state.selected.filter(item => item !== tag);
      state.rejected = state.rejected.filter(item => item !== tag);
      if (preference === 'neutral') state.selected.push(tag);
      if (preference === 'preferred') state.rejected.push(tag);
      revision++;
      stage('keywords');
      message('prompt-message');
      renderKeywords(); renderFusion(); $('chip-list').children[index].focus();
    });
  }));
  updatePrompt();
}

$('sample').addEventListener('click', () => {
  $('idea-input').value = samples[sampleIndex++ % samples.length];
  $('idea-input').dispatchEvent(new Event('input'));
  $('idea-input').focus();
});

$('reference-upload').onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const image = await loadPhoto(file);
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 900 / Math.max(image.width, image.height));
    canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    pendingPhoto = canvas.toDataURL('image/jpeg', .83);
    const preview = $('reference-upload-preview');
    const thumbnail = new Image(); thumbnail.src = pendingPhoto; thumbnail.alt = '上传的美甲参考图';
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'text-button'; remove.textContent = '移除';
    remove.onclick = () => { pendingPhoto = ''; preview.hidden = true; $('reference-upload').value = ''; $('idea-input').required = true; };
    preview.replaceChildren(thumbnail, document.createTextNode('生成关键词时可交由 AI 分析此参考图。'), remove);
    preview.hidden = false; $('idea-input').required = false;
  } catch (error) { message('idea-message', error.message); }
};

$('idea-form').addEventListener('submit', async event => {
  event.preventDefault();
  const idea = $('idea-input').value.trim() || (pendingPhoto ? '请分析参考图中的美甲元素' : '');
  if (!idea) return message('idea-message', '写下一两个关键词就可以开始。');
  busy('analyze', '正在生成…');
  message('idea-message');
  message('prompt-message');
  try {
    const settings = await config;
    let suggested = suggestLocally(idea);
    if (settings.ai) {
      try { suggested = await api('analyze', { idea, image: pendingPhoto }); }
      catch { message('idea-message', 'AI 暂时不可用，已根据你的描述整理本地关键词。'); }
    } else if (pendingPhoto) message('idea-message', '参考图已添加。启用视觉 AI 后可识别图中元素，也可以补充文字。');
    const rejected = [...new Set([...exclusions(idea), ...(suggested.rejected || [])])];
    state = { ...suggested, idea, rejected, tags: [...new Set([...rejected, ...suggested.tags])].slice(0, 15), selected: suggested.selected.filter(tag => !rejected.includes(tag)) };
    revision++;
    renderKeywords();
    renderFusion();
    stage('keywords');
  } finally { busy('analyze'); }
});

function addTag(value) {
  const tag = value.trim().slice(0, 12);
  if (!tag) return;
  if (!state.tags.includes(tag)) {
    const replaceable = state.tags.findLastIndex(item => !state.selected.includes(item) && !state.rejected.includes(item));
    if (state.tags.length >= 15 && replaceable < 0) return message('idea-message', '最多保留 15 个词，可先将一项切回待定。');
    if (state.tags.length >= 15) state.tags.splice(replaceable, 1);
    state.tags.push(tag);
  }
  state.rejected = state.rejected.filter(item => item !== tag);
  if (!state.selected.includes(tag)) state.selected.push(tag);
  revision++; renderKeywords(); renderFusion();
}

$('tag-form').onsubmit = event => { event.preventDefault(); addTag($('new-tag').value); $('new-tag').value = ''; };
$('refresh-tags').onclick = async () => {
  const fixed = [...new Set([...state.selected, ...state.rejected])];
  const curated = (await config).keywords || [];
  const suggestions = [...suggestLocally(state.idea).tags, ...curated, ...guide.flatMap(([, , tags]) => tags), ...Object.keys(aliases)];
  state.tags = [...fixed, ...new Set(suggestions.filter(tag => !state.tags.includes(tag)))].slice(0, Math.max(12, fixed.length));
  renderKeywords();
};

$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('prompt-text').textContent);
    message('prompt-message', '提示词已复制。');
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents($('prompt-text'));
    selection.removeAllRanges();
    selection.addRange(range);
    message('prompt-message', '已选中提示词，可手动复制。');
  }
});

function updateFavorites() {
  $('saved-count').textContent = saved.size || '';
  document.querySelectorAll('.save-button').forEach(button => {
    const active = saved.has(button.dataset.reference);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? '取消收藏' : '收藏此款');
    button.title = active ? '取消收藏' : '收藏此款';
  });
}

function toggleFavorite(item) {
  if (saved.has(item.id)) saved.delete(item.id);
  else saved.set(item.id, item);
  try { localStorage.setItem('nail-atelier-favorites', JSON.stringify([...saved.values()])); } catch { /* Keep in-memory favorites when storage is unavailable. */ }
  if ($('favorites-dialog').open) renderFavorites();
  updateFavorites();
}

function imageFeedback(item) {
  if (!feedback.has(item.id)) feedback.set(item.id, { id: item.id, title: item.title, tags: item.tags, removed: [], active: false, rating: '', note: '' });
  return feedback.get(item.id);
}

function fusion() {
  return [...feedback.values()].filter(entry => entry.active && entry.rating !== 'dislike').map(entry => ({ ...entry,
    kept: entry.tags.filter(tag => !entry.removed.includes(tag) && !state.rejected.includes(tag)) }));
}

function commitFeedback(id, origin) {
  revision++;
  saveLocal('image-feedback', [...feedback]);
  updatePrompt(); renderFusion();
  if (id) document.querySelectorAll('.reference-feedback').forEach(node => {
    if (node.dataset.feedbackId === id && node !== origin) node.refreshFeedback();
  });
}

function renderFusion() {
  const box = $('fusion-summary');
  const parts = fusion();
  if (!parts.length) { box.textContent = '在参考款上勾选「参与融合」后，保留的元素会显示在这里。'; return; }
  box.replaceChildren(...parts.map(part => {
    const line = document.createElement('p');
    line.textContent = `${part.title} · ${part.kept.join('、') || '无保留元素'}${part.removed.length ? `（此款略去 ${part.removed.join('、')}）` : ''}`;
    return line;
  }));
  const counts = new Map();
  parts.forEach(part => part.removed.forEach(tag => counts.set(tag, (counts.get(tag) || 0) + 1)));
  counts.forEach((count, tag) => {
    if (count < 2 || state.rejected.includes(tag)) return;
    const action = document.createElement('button'); action.className = 'button quiet'; action.type = 'button'; action.textContent = `全局排除 ${tag}`;
    action.onclick = () => {
      state.rejected.push(tag); state.selected = state.selected.filter(value => value !== tag);
      if (!state.tags.includes(tag) && state.tags.length < 15) state.tags.push(tag);
      commitFeedback(); renderKeywords();
    };
    box.append(action);
  });
  const unresolved = conflicts([...new Set(parts.flatMap(part => part.kept))]).filter(group => !group.some(tag => state.selected.includes(tag)));
  if (unresolved.length) {
    const note = document.createElement('p'); note.className = 'helper'; note.textContent = `参考存在不同偏好：${unresolved.map(group => group.join(' / ')).join('、')}。点选一项确认。`; box.append(note);
    unresolved.flat().forEach(tag => { const choice = makeChip(tag, 'neutral', () => addTag(tag)); box.append(choice); });
  }
}

function feedbackControls(item) {
  const container = document.createElement('div'); container.className = 'reference-feedback';
  container.dataset.feedbackId = item.id;
  const entry = imageFeedback(item);
  function render() {
    const chips = document.createElement('div'); chips.className = 'chips';
    chips.append(...item.tags.map((tag, index) => makeChip(tag, entry.removed.includes(tag) ? 'rejected' : 'preferred', () => {
      entry.removed = entry.removed.includes(tag) ? entry.removed.filter(value => value !== tag) : [...entry.removed, tag];
      commitFeedback(item.id, container); render(); container.querySelectorAll('.chip')[index]?.focus();
    })));
    const actions = document.createElement('div'); actions.className = 'toolbar feedback-toolbar';
    const active = document.createElement('label');
    const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.checked = entry.active;
    toggle.onchange = () => { entry.active = toggle.checked; if (entry.active && entry.rating === 'dislike') entry.rating = ''; commitFeedback(item.id, container); render(); };
    active.append(toggle, '参与融合'); actions.append(active);
    for (const [rating, label] of [['like', '喜欢'], ['dislike', '不喜欢']]) {
      const button = document.createElement('button'); button.className = 'text-button'; button.type = 'button'; button.textContent = label;
      button.setAttribute('aria-pressed', String(entry.rating === rating));
      button.onclick = () => {
        entry.rating = entry.rating === rating ? '' : rating;
        if (entry.rating === 'like') entry.active = true;
        if (entry.rating === 'dislike') entry.active = false;
        commitFeedback(item.id, container); render();
        if (entry.rating && !staticSite) api('feedback', { rating: entry.rating }).catch(() => {});
      };
      actions.append(button);
    }
    const note = document.createElement('input'); note.type = 'text'; note.placeholder = '补充此图的偏好'; note.setAttribute('aria-label', `${item.title} 的补充偏好`);
    note.maxLength = 120; note.value = entry.note;
    note.oninput = () => { entry.note = note.value; commitFeedback(item.id, container); };
    container.replaceChildren(chips, actions, note);
  }
  container.refreshFeedback = render;
  render(); return container;
}

function card(item) {
  const article = document.createElement('article');
  article.className = 'reference-card';
  const open = document.createElement('button');
  open.className = 'reference-open';
  open.type = 'button';
  open.addEventListener('click', () => showDetail(item));
  const frame = document.createElement('div');
  frame.className = 'image-frame';
  const image = new Image();
  image.src = imageURL(item.image);
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  frame.append(image);
  const info = document.createElement('div');
  info.className = 'reference-meta';
  const title = document.createElement('h3');
  title.textContent = item.title;
  const tags = document.createElement('p');
  tags.textContent = [item.source, item.author].filter(Boolean).join(' · ');
  info.append(title, tags);
  open.append(frame, info);
  const save = document.createElement('button');
  save.className = 'icon-button save-button';
  save.type = 'button';
  save.dataset.reference = item.id;
  save.dataset.icon = 'heart';
  decorate(save);
  save.addEventListener('click', () => toggleFavorite(item));
  article.append(open, save, feedbackControls(item));
  return article;
}

function showDetail(item) {
  $('detail-title').textContent = item.title;
  const image = new Image();
  image.src = imageURL(item.image);
  image.alt = item.title;
  image.referrerPolicy = 'no-referrer';
  const photo = document.createElement('div'); photo.className = 'detail-image-shell';
  photo.append(image);
  const metadata = document.createElement('p'); metadata.className = 'source-details';
  metadata.textContent = [item.source, item.author, item.tags.join(' · ')].filter(Boolean).join('　/　');
  const zoomBar = document.createElement('div'); zoomBar.className = 'toolbar detail-actions detail-zoom';
  const label = document.createElement('label'); label.append('大图缩放');
  const zoom = document.createElement('select');
  for (const value of [100, 150, 200]) zoom.add(new Option(`${value}%`, value));
  zoom.onchange = () => {
    image.style.width = `${zoom.value}%`;
    photo.scrollLeft = (photo.scrollWidth - photo.clientWidth) / 2;
    photo.scrollTop = (photo.scrollHeight - photo.clientHeight) / 2;
  };
  label.append(zoom); zoomBar.append(label);
  const actions = document.createElement('div');
  actions.className = 'detail-actions';
  const use = document.createElement('button');
  use.className = 'button outline';
  use.type = 'button';
  use.append(icon('brush'), document.createTextNode('以此款为灵感'));
  use.addEventListener('click', () => {
    imageFeedback(item).active = true;
    imageFeedback(item).rating = 'like';
    commitFeedback(item.id);
    $('detail-dialog').close();
    if ($('favorites-dialog').open) $('favorites-dialog').close();
    const input = $('custom-input');
    const note = `参考「${item.title}」${item.tags.length ? `的${item.tags.slice(0, 4).join('、')}` : ''}。`;
    input.value = `${note}${input.value}`.slice(0, input.maxLength);
    input.dispatchEvent(new Event('input'));
    stage('custom');
    input.focus();
  });
  actions.append(use);
  if (item.url) {
    const source = document.createElement('a');
    source.href = item.url;
    source.className = 'button quiet';
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.append(document.createTextNode('查看原始来源'), icon('external'));
    actions.append(source);
  }
  $('detail-body').replaceChildren(photo, zoomBar, metadata, feedbackControls(item), actions);
  $('detail-dialog').showModal();
}

function renderFavorites() {
  const designs = studio.savedVersions().map(version => {
    const tile = document.createElement('a'); tile.href = '#history'; tile.className = 'reference-card favorite-design';
    const image = new Image(); image.src = version.image || buildSheet(version.fingers).toDataURL(); image.alt = version.name;
    tile.append(image, document.createTextNode(`${version.name} · ${version.title}`));
    tile.onclick = () => $('favorites-dialog').close(); return tile;
  });
  if (saved.size || designs.length) $('favorites-body').replaceChildren(...[...saved.values()].map(card), ...designs);
  else {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = '还没有收藏。点一下参考图右上角的爱心，就能把它留在这里。';
    $('favorites-body').replaceChildren(empty);
  }
  updateFavorites();
}

document.querySelectorAll('[data-favorites]').forEach(button => button.addEventListener('click', () => {
  renderFavorites();
  $('favorites-dialog').showModal();
}));

function renderGallery(items) {
  currentGallery = items;
  const filter = $('gallery-filter');
  const current = filter.value;
  const available = [...new Set(items.flatMap(item => item.tags))].sort((a, b) => a.localeCompare(b, 'zh'));
  filter.replaceChildren(new Option('全部款式', ''), ...available.map(tag => new Option(tag, tag)));
  filter.value = available.includes(current) ? current : '';
  paintGallery();
}

function paintGallery() {
  const filter = $('gallery-filter').value;
  const items = filter ? currentGallery.filter(item => item.tags.includes(filter)) : currentGallery;
  $('reference-count').textContent = `${items.length} 款`;
  $('gallery').replaceChildren(...items.map(card));
  if (!items.length) {
    const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = '当前条件下没有符合的参考款，可减少非必要排除条件后重试。'; $('gallery').append(empty);
  }
  updateFavorites();
}

$('gallery-filter').onchange = paintGallery;
$('gallery-prev').onclick = () => $('gallery').scrollBy({ left: -$('gallery').clientWidth * .83 });
$('gallery-next').onclick = () => $('gallery').scrollBy({ left: $('gallery').clientWidth * .83 });

async function displayableReferences(items) {
  const checked = await Promise.all(items.map(item => new Promise(resolve => {
    const image = new Image();
    const timer = setTimeout(() => finish(false), 3500);
    function finish(loaded) {
      clearTimeout(timer);
      image.onload = image.onerror = null;
      resolve(loaded ? item : null);
    }
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.referrerPolicy = 'no-referrer';
    image.src = imageURL(item.image);
  })));
  return checked.filter(Boolean);
}

async function colorHistogram(src) {
  const photo = new Image(); photo.src = imageURL(src);
  await photo.decode();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const side = Math.min(photo.width, photo.height);
  ctx.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, 32, 32);
  const pixels = ctx.getImageData(0, 0, 32, 32).data;
  const bins = new Float32Array(512);
  for (let index = 0; index < pixels.length; index += 4) {
    const bucket = (pixels[index] >> 5) * 64 + (pixels[index + 1] >> 5) * 8 + (pixels[index + 2] >> 5);
    bins[bucket] += 1 / 1024;
  }
  return bins;
}

async function compareUploadedColors(items, upload) {
  if (!upload) return new Map();
  const reference = await colorHistogram(upload).catch(() => null);
  if (!reference) return new Map();
  const results = await Promise.all(items.filter(item => item.image.startsWith('/assets/')).map(async item => {
    const bins = await colorHistogram(item.image).catch(() => null);
    return [item.id, bins ? bins.reduce((sum, value, index) => sum + Math.min(value, reference[index]), 0) : 0];
  }));
  return new Map(results);
}

$('find-references').addEventListener('click', async () => {
  const current = revision;
  const { idea, selected, rejected } = state;
  const tags = [...new Set([...selected, ...fusion().flatMap(part => part.kept)])];
  busy('find-references', '正在查找…');
  message('prompt-message');
  let result = { items: [], status: 'unconfigured' };
  let similarity;
  try {
    try {
      if (!staticSite) result = await api('references', { idea, tags, rejected });
      result.items = await displayableReferences(result.items);
      if (!result.items.length && result.status === 'available') result.status = 'empty';
    } catch { result.status = 'unavailable'; }
    similarity = await compareUploadedColors(references, pendingPhoto);
  }
  finally { busy('find-references'); }
  if (current !== revision) return message('prompt-message', '关键词已更新，请重新查找参考款。');
  const candidates = [...result.items, ...references].filter(item => feedback.get(item.id)?.rating !== 'dislike');
  const unique = [...new Map(candidates.map(item => [item.image, item])).values()];
  const ranked = rankReferences(idea, tags, rejected, unique, profile.enabled ? [profile.notes] : [], similarity);
  const externalCount = ranked.filter(item => item.source === '小红书').length;
  renderGallery(ranked);
  const prefix = { unavailable: '外部参考暂不可用。', empty: '没有找到可展示的外部参考。', unconfigured: '', available: '' }[result.status];
  $('gallery-caption').textContent = prefix + `找到 ${ranked.length} 款符合条件的参考。${externalCount ? ` 含小红书 ${externalCount} 款。` : ''}${ranked.length < 5 ? '可减少非必要条件后重新查找。' : ''}`;
  stage('references');
  $('references').scrollIntoView({ block: 'start' });
});

$('rerank').onclick = () => $('find-references').click();

$('custom-form').addEventListener('submit', async event => {
  event.preventDefault();
  const description = $('custom-input').value.trim() || '按当前偏好和十指配置设计。';
  if (conflicts(state.selected).length) return message('draw-message', '请先在关键词区解决已选项冲突。');
  const { base, selected, mode, rejected } = state;
  const idea = mode === 'example' ? '按用户提供的细节设计美甲' : base;
  const tags = mode === 'example' ? [] : selected;
  const parts = fusion();
  const snapshot = studio.fingers();
  const exclusionsForDraw = [...new Set([...rejected, ...exclusions(description)])];
  const lockedClash = snapshot.findIndex(item => item.locked && exclusionsForDraw.some(tag => [item.finish, item.motif, item.shape, item.length].some(value => value.includes(tag))));
  if (lockedClash >= 0) return message('draw-message', `${fingerLabel(lockedClash)}的锁定设计与排除项冲突。请确认后解锁该指，或调整排除项。`);
  const drawMode = $('draw-mode').value;
  stage('custom');
  busy('draw', '正在绘制…');
  $('design-result').hidden = true;
  message('draw-message', '正在准备设计图。');
  try {
    let image;
    if ((await config).ai) {
      message('draw-message', '正在生成 AI 效果图，通常需要等待片刻。');
      try {
        ({ image } = await api('draw', { idea, tags, description, rejected: exclusionsForDraw, fingers: snapshot, mode: drawMode, prompt: makePrompts(state, parts).generation, referenceIds: parts.map(part => part.id), image: drawMode === 'reference' ? pendingPhoto : '' }));
      }
      catch { message('draw-message', 'AI 绘图暂时不可用，已绘制本地甲片草图。'); }
    } else message('draw-message', '已绘制本地甲片草图。');
    if (image) message('draw-message');
    const local = image ? snapshot : applyBrief(snapshot, description, [...tags, ...parts.flatMap(part => part.kept)], rejected);
    studio.addVersion({ image, snapshot: local, title: image ? '专属美甲 · AI 效果图' : '专属美甲 · 本地十指草图', description });
  } catch { message('draw-message', '绘制失败，请稍后再试。'); }
  finally { busy('draw'); }
});

renderKeywords();
renderGallery(rankReferences(state.idea, state.selected, state.rejected, references));
renderFusion();

function renderProfile() {
  $('profile-enabled').checked = profile.enabled;
  $('profile-notes').value = profile.notes;
  $('profile-notes').disabled = !profile.enabled;
}

$('profile-enabled').onchange = () => { profile.enabled = $('profile-enabled').checked; persistProfile(); renderProfile(); };
$('profile-save').onclick = () => {
  if (!profile.enabled) return message('profile-message', '请先启用长期偏好。');
  const notes = $('profile-notes').value.trim();
  profile.notes = notes || [...new Set([...state.selected, ...fusion().flatMap(part => part.kept)])].join('、');
  persistProfile(); renderProfile(); message('profile-message', '已保存审美偏好。');
};
$('profile-clear').onclick = () => { profile.notes = ''; persistProfile(); renderProfile(); message('profile-message', '已清空审美偏好。'); };
renderProfile();

for (const [category, note, tags] of guide) {
  const details = document.createElement('details');
  const heading = document.createElement('summary'); heading.textContent = category;
  const text = document.createElement('p'); text.textContent = note;
  const choices = document.createElement('div'); choices.className = 'chips';
  choices.append(...tags.map(tag => makeChip(tag, 'neutral', () => { addTag(tag); message('idea-message', `已加入「${tag}」。`); $('keywords').scrollIntoView(); })));
  details.append(heading, text, choices); $('guide-list').append(details);
}
inspirationLinks.forEach((url, index) => {
  const link = document.createElement('a'); link.href = url; link.className = 'button quiet'; link.target = '_blank'; link.rel = 'noopener noreferrer';
  link.append(`小红书参考 ${index + 1}`, icon('external')); $('note-links').append(link);
});

let account;
function persistProfile() {
  if (account) api('account/profile', profile).catch(() => message('profile-message', '偏好暂留在当前页面，账号保存未完成。'));
  else saveLocal('profile', profile);
}

function setAccount(data) {
  account = data.user;
  $('account-button').textContent = account ? '退出登录' : '登录';
  profile = account ? { enabled: data.profile?.enabled === true, notes: data.profile?.notes || '' } : loadLocal('profile', { enabled: false, notes: '' });
  renderProfile();
}
if (!staticSite) fetch('/api/account').then(response => response.json()).then(setAccount).catch(() => {});
$('account-button').onclick = async () => {
  if (account) {
    try { setAccount(await api('account/logout', {})); }
    catch { message('profile-message', '退出失败，请重试。'); }
  } else $('account-dialog').showModal();
};
$('account-form').onsubmit = async event => {
  event.preventDefault();
  try {
    setAccount(await api(`account/${event.submitter?.value || 'login'}`, { email: $('account-email').value, password: $('account-password').value }));
    $('account-password').value = ''; message('account-message'); $('account-dialog').close();
  } catch (error) { message('account-message', error.message); }
};
