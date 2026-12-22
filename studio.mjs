import { exclusions, matchTags } from './design.mjs';
import { imageURL, staticSite } from './runtime.mjs';
import { catColorMap, ornamentMap, patternMap } from './paint-catalog.mjs';
import { cleanLayers, renderLayers } from './paint-art.mjs';
import { createPaintboard } from './paintboard.mjs';

const $ = id => document.getElementById(id);
const fingerNames = ['拇指', '食指', '中指', '无名指', '小指'];
const shapes = ['方圆甲', '圆甲', '椭圆甲', '杏仁甲', '梯形甲', '尖形甲'];
const finishes = ['亮面', '猫眼', '丝绒猫眼', '玻璃珠猫眼', '宽光猫眼', '星空猫眼', '陶瓷猫眼', '哑光', '珍珠光', '法式', '微法式', '侧法式', '反法式', 'V形法式', '细闪', '果冻感', '渐变'];
const colors = { 浅紫色: '#b58aaf', 奶白色: '#eee1d4', 奶咖色: '#b58d72', 裸粉色: '#cb95a2', 鼠尾草绿: '#8b9c78', 雾蓝色: '#8ca7be', 酒红色: '#883e51', 樱桃红: '#a33248', 红棕色: '#83483e', 黑色: '#302831', 银色: '#b4adbb', 橙色: '#d48460', 黄色: '#e0b558' };
const fields = [ ['color', '颜色', 'color'], ['code', '色号', 'text'], ['shape', '甲型', shapes], ['length', '长度', ['短甲', '中短甲', '长甲']], ['finish', '质感', finishes], ['motif', '图案 / 装饰', 'text'], ['technique', '工艺说明', 'text'] ];

export function loadLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`nailmuse-${key}`)) ?? fallback; }
  catch { return fallback; }
}

export function saveLocal(key, value) {
  try { localStorage.setItem(`nailmuse-${key}`, JSON.stringify(value)); return true; }
  catch { return false; }
}

export function fingerLabel(index) { return `${index < 5 ? '左手' : '右手'}${fingerNames[index % 5]}`; }

export function newFingers() {
  return Array.from({ length: 10 }, () => ({ color: '#bc8896', code: '', shape: '方圆甲', length: '短甲', finish: '亮面', motif: '', technique: '', locked: false, paintEffect: '', layers: [] }));
}

export function parseFingers(items) {
  if (!Array.isArray(items) || items.length !== 10) return null;
  const clean = newFingers();
  return clean.map((fallback, index) => {
    const item = items[index] || {};
    const result = { ...fallback, locked: item.locked === true, paintEffect: catColorMap.has(item.paintEffect) ? item.paintEffect : '', layers: cleanLayers(item.layers) };
    for (const [key, , kind] of fields) {
      if (typeof item[key] !== 'string') continue;
      if (Array.isArray(kind) && !kind.includes(item[key])) continue;
      if (kind === 'color' && !/^#[0-9a-f]{6}$/i.test(item.color)) continue;
      result[key] = item[key].slice(0, 72);
    }
    return result;
  });
}

export function applyTags(fingers, tags) {
  const color = tags.find(tag => colors[tag]);
  const shape = tags.map(tag => ({ 短圆甲: '圆甲', 短方圆甲: '方圆甲' })[tag] || tag).find(tag => shapes.includes(tag));
  const length = tags.map(tag => ({ 短圆甲: '短甲', 短方圆甲: '短甲' })[tag] || tag).find(tag => ['短甲', '中短甲', '长甲'].includes(tag));
  const finish = tags.find(tag => finishes.includes(tag));
  const motifs = tags.filter(tag => ['小花', '珍珠', '银箔', '蝴蝶结', '星星', '线条', '水钻', '水波纹', '立体装饰'].includes(tag));
  return fingers.map((item, index) => item.locked ? item : { ...item,
    ...(color ? { color: colors[color], code: '', paintEffect: '' } : {}), ...(shape ? { shape } : {}), ...(length ? { length } : {}), ...(finish ? { finish } : {}),
    ...(motifs.length && index % 5 === 3 ? { motif: motifs.join('、') } : {}) });
}

export function applyBrief(fingers, description, tags, hardExclusions = []) {
  const blocked = [...new Set([...hardExclusions, ...exclusions(description)])];
  const changes = matchTags(description).filter(tag => !blocked.includes(tag));
  const mentioned = new Set();
  for (const [, side, finger] of description.matchAll(/(左手|右手)?\s*(拇指|食指|中指|无名指|小指)/g)) {
    const index = fingerNames.indexOf(finger);
    if (side !== '右手') mentioned.add(index);
    if (side !== '左手') mentioned.add(index + 5);
  }
  const existing = fingers.map(item => item.locked ? item : { ...item,
    finish: blocked.some(tag => item.finish === tag || item.finish.includes(tag)) ? '亮面' : item.finish,
    motif: item.motif.split(/[、，,]/).filter(motif => !blocked.some(tag => motif.includes(tag))).join('、') });
  const matching = [...changes, ...(mentioned.size ? [] : tags)].filter(tag => !blocked.includes(tag));
  if (!mentioned.size) return applyTags(existing, matching);
  return existing.map((item, index) => {
    if (item.locked || !mentioned.has(index)) return item;
    const localized = applyTags(Array(4).fill(item), matching);
    return localized[3];
  });
}

export function drawPlate(ctx, x, y, width, length, item, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const w = width / 2;
  const h = length / 2;
  const plate = new Path2D();
  plate.moveTo(-w, h * .57);
  plate.quadraticCurveTo(-w * 1.1, 0, -w * .83, -h * .64);
  if (item.shape === '方圆甲') plate.bezierCurveTo(-w * .78, -h, w * .78, -h, w * .83, -h * .64);
  else if (item.shape === '梯形甲') plate.bezierCurveTo(-w * .61, -h, w * .61, -h, w * .83, -h * .64);
  else if (item.shape === '杏仁甲') plate.bezierCurveTo(-w * .36, -h * 1.2, w * .36, -h * 1.2, w * .83, -h * .64);
  else if (item.shape === '尖形甲') { plate.lineTo(0, -h); plate.lineTo(w * .83, -h * .64); }
  else plate.bezierCurveTo(-w * .62, -h * 1.08, w * .62, -h * 1.08, w * .83, -h * .64);
  plate.quadraticCurveTo(w * 1.1, 0, w, h * .57);
  plate.bezierCurveTo(w, h, -w, h, -w, h * .57);
  plate.closePath();
  ctx.globalAlpha = item.finish === '果冻感' ? .79 : 1;
  ctx.fillStyle = item.color;
  ctx.fill(plate);
  ctx.clip(plate);
  const magnetic = item.finish.includes('猫眼') ? catColorMap.get(item.paintEffect) : undefined;
  const sheen = ctx.createLinearGradient(-w, -h, w, h);
  if (magnetic) {
    sheen.addColorStop(.23, '#ffffff00'); sheen.addColorStop(.43, `${magnetic.glow}88`);
    sheen.addColorStop(.52, `${magnetic.glow}ee`); sheen.addColorStop(.77, '#ffffff00');
  } else {
    sheen.addColorStop(0, '#ffffff11');
    sheen.addColorStop(.48, item.finish.includes('猫眼') || item.finish === '珍珠光' ? '#fffaffb5' : '#ffffff24');
    sheen.addColorStop(1, item.finish === '渐变' ? '#ffe8e1c0' : '#44162c29');
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(-w, -h, width, length);
  if (item.finish.includes('法式')) {
    ctx.fillStyle = '#fff5e9';
    ctx.beginPath();
    if (item.finish === '侧法式') ctx.ellipse(w, 0, w * .34, h, 0, 0, 2 * Math.PI);
    else if (item.finish === '反法式') ctx.ellipse(0, h * .86, w, h * .23, 0, 0, 2 * Math.PI);
    else if (item.finish === 'V形法式') {
      ctx.moveTo(-w, -h); ctx.lineTo(-w, -h * .55); ctx.lineTo(0, -h * .11); ctx.lineTo(w, -h * .55); ctx.lineTo(w, -h); ctx.closePath();
    } else ctx.ellipse(0, -h * .85, w, h * (item.finish === '微法式' ? .18 : .38), 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  if (magnetic || item.finish === '细闪' || item.motif.includes('银箔')) {
    ctx.fillStyle = '#fff6efba';
    for (let i = 0; i < 18; i++) ctx.fillRect(-w + (i * 13 % 43) * width / 43, -h + (i * 17 % 53) * length / 53, w / 14, w / 14);
  }
  if (item.motif.includes('小花')) {
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 2 / 5;
      ctx.fillStyle = '#f9eee3';
      ctx.beginPath(); ctx.ellipse(Math.cos(t) * w * .29, Math.sin(t) * w * .29, w * .19, w * .11, t, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#cda06c';
    ctx.beginPath(); ctx.arc(0, 0, w * .11, 0, Math.PI * 2); ctx.fill();
  }
  if (item.motif.includes('珍珠') || item.motif.includes('水钻')) {
    ctx.fillStyle = '#fff6ef';
    ctx.beginPath(); ctx.arc(w * .23, h * .27, w * .11, 0, Math.PI * 2); ctx.fill();
  }
  renderLayers(ctx, item.layers, width, length);
  ctx.restore();
}

export function buildSheet(fingers, excluded = [], notes = '', full = false) {
  const canvas = document.createElement('canvas');
  const width = 1160;
  const height = full ? 1170 : 710;
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = '#faf4ee'; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#e0c6c8'; ctx.strokeRect(28, 28, 1104, height - 56);
  ctx.fillStyle = '#722f46'; ctx.font = 'bold 36px serif'; ctx.fillText(full ? 'NailMuse · 美甲师制作单' : 'NailMuse · 十指甲片设计', 67, 86);
  fingers.forEach((item, index) => {
    const x = 168 + (index % 5) * 205;
    const y = 205 + Math.floor(index / 5) * 255;
    drawPlate(ctx, x, y, 74, item.length === '长甲' ? 152 : item.length === '中短甲' ? 134 : 111, item);
    ctx.textAlign = 'center'; ctx.fillStyle = '#522b39'; ctx.font = '22px sans-serif'; ctx.fillText(fingerLabel(index), x, y + 102);
    ctx.font = '15px sans-serif'; ctx.fillText(`${item.shape} · ${item.length} · ${item.finish}`, x, y + 130, 190);
    const materials = [...new Set(item.layers?.map(layer => patternMap.get(layer.id)?.name || ornamentMap.get(layer.id)?.name).filter(Boolean))];
    if (item.code || item.motif || materials.length) ctx.fillText([item.code, item.motif, ...materials].filter(Boolean).join(' · '), x, y + 153, 190);
    ctx.textAlign = 'left';
    if (full) {
      ctx.font = '16px sans-serif';
      ctx.fillText(`${fingerLabel(index)}  ${item.color}  ${item.technique || `建议${item.finish}封层`} ${item.code}`, 68 + (index > 4 ? 552 : 0), 739 + (index % 5) * 34, 484);
    }
  });
  if (full) {
    ctx.font = '18px sans-serif';
    ctx.fillText(`明确排除：${excluded.join('、') || '无'}`, 68, 950, 1000);
    ctx.fillText(`备注：${notes.trim() || '按甲片图与逐指说明制作'}`, 68, 984, 1000);
    const complexity = fingers.filter(item => item.motif || item.layers?.length || ['猫眼', '渐变', '法式'].includes(item.finish)).length;
    ctx.fillText(`复杂度参考：${complexity > 5 ? '较高' : complexity > 0 ? '中等' : '基础'}　　材料参考：可卸底胶、对应色胶、造型饰材、封层`, 68, 1018, 1000);
    ctx.fillText('NM 为站内参考色号。实际色号、效果、工艺和报价以美甲师确认为准。', 68, 1082, 1000);
  }
  return canvas;
}

export async function loadPhoto(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 16_000_000) throw new Error('请选择 16 MB 以内的 JPG、PNG 或 WebP。');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally { URL.revokeObjectURL(url); }
}

function canvasPosition(event, canvas) {
  const bounds = canvas.getBoundingClientRect();
  return [(event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height];
}

function downloadImage(url, filename) {
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
}

export function createStudio({ getPreferences, status }) {
  let fingers = parseFingers(loadLocal('fingers', null)) || newFingers();
  let versions = loadLocal('versions', []);
  let focused = 0;
  let selectedVersions = [];
  let visibleVersion;
  let paintboard;
  let photo;
  let original = false;
  let overlays = newFingers().map((_, index) => ({ x: .22 + (index % 5) * .14, y: .4 + Math.abs(2 - index % 5) * .045, angle: 0, scale: 41, visible: index < 5 }));
  const tryControls = ['x', 'y', 'angle', 'scale'];
  const tryCanvas = $('try-canvas');

  function renderTry() {
    if (!photo) return;
    const ctx = tryCanvas.getContext('2d');
    const width = tryCanvas.width;
    const height = tryCanvas.height;
    ctx.drawImage(photo, 0, 0, width, height);
    if (!original) overlays.forEach(({ x, y, angle, scale, visible }, index) => {
      if (visible) drawPlate(ctx, x * width, y * height, scale * width / 750, scale * width / 490, fingers[index], angle * Math.PI / 180);
    });
    $('try-download').href = tryCanvas.toDataURL('image/png');
  }

  function updateSheet() {
    saveLocal('fingers', fingers);
    renderTry();
    const text = document.createElement('p');
    text.className = 'helper';
    const codes = [...new Set(fingers.map(item => item.code).filter(Boolean))];
    const localCodes = codes.filter(code => /^NM-[SC]\d{2}$/.test(code));
    const physical = codes.filter(code => !localCodes.includes(code));
    text.textContent = [localCodes.length ? `站内色号：${localCodes.join('、')}` : '', physical.length ? `实物色号：${physical.join('、')}` : '实物色号可在十指设计中填写。'].filter(Boolean).join(' · ');
    $('delivery-preview').replaceChildren(text);
  }

  function renderFingers() {
    const makeRow = left => {
      const row = document.createElement('div'); row.className = 'finger-row';
      fingers.slice(left, left + 5).forEach((item, offset) => {
        const index = left + offset;
        const button = document.createElement('button'); button.type = 'button'; button.className = 'finger-button';
        button.setAttribute('aria-pressed', String(index === focused)); button.title = fingerLabel(index);
        const patch = document.createElement('i'); patch.style.background = item.color;
        button.append(patch, document.createTextNode(`${fingerLabel(index)}${item.locked ? ' · 已锁定' : ''}`));
        button.onclick = () => { focused = index; renderFingers(); };
        row.append(button);
      });
      return row;
    };
    $('finger-rows').replaceChildren(makeRow(0), makeRow(5));
    const item = fingers[focused];
    const controls = fields.map(([key, name, kind]) => {
      const label = document.createElement('label'); label.append(name);
      const control = document.createElement(Array.isArray(kind) ? 'select' : 'input');
      if (Array.isArray(kind)) kind.forEach(value => control.add(new Option(value, value)));
      else { control.type = kind; control.maxLength = 72; }
      control.value = item[key]; control.disabled = item.locked;
      control.onchange = () => {
        item[key] = control.value;
        updateSheet();
        if (key === 'color') renderFingers();
      };
      label.append(control);
      return label;
    });
    const lock = document.createElement('label'); lock.className = 'lock-control';
    const input = document.createElement('input'); input.type = 'checkbox'; input.checked = item.locked;
    input.onchange = () => { item.locked = input.checked; renderFingers(); updateSheet(); };
    lock.append(input, '锁定此指');
    $('finger-editor').replaceChildren(...controls, lock);
    paintboard?.sync();
  }

  function renderVersions() {
    const container = $('version-list');
    if (!versions.length) { container.textContent = '还没有保存的版本。'; return; }
    container.replaceChildren(...versions.map(version => {
      const row = document.createElement('div'); row.className = 'version-row';
      const compare = document.createElement('label');
      const check = document.createElement('input'); check.type = 'checkbox'; check.checked = selectedVersions.includes(version.id);
      check.onchange = () => {
        selectedVersions = check.checked ? [...selectedVersions, version.id].slice(-2) : selectedVersions.filter(id => id !== version.id);
        $('comparison').replaceChildren(...selectedVersions.map(id => {
          const entry = versions.find(candidate => candidate.id === id);
          const image = new Image(); image.alt = `${entry.name} 对比图`; image.src = entry.image || buildSheet(entry.fingers).toDataURL(); return image;
        }));
        $('comparison').hidden = !selectedVersions.length;
        renderVersions();
      };
      compare.append(check, ` ${version.name}${version.favorite ? ' · 已收藏' : ''}`);
      const restore = document.createElement('button'); restore.className = 'button quiet'; restore.type = 'button'; restore.textContent = '恢复';
      restore.onclick = () => { fingers = parseFingers(version.fingers); renderFingers(); updateSheet(); showVersion(version); };
      const save = document.createElement('button'); save.className = 'text-button'; save.type = 'button'; save.textContent = version.favorite ? '取消收藏' : '收藏';
      save.onclick = () => { version.favorite = !version.favorite; saveLocal('versions', versions); renderVersions(); };
      const exportButton = document.createElement('button'); exportButton.className = 'text-button'; exportButton.type = 'button'; exportButton.textContent = '导出';
      exportButton.onclick = () => downloadImage(buildSheet(version.fingers, version.excluded, version.description, true).toDataURL(), `NailMuse-${version.name}.png`);
      row.append(compare, restore, save, exportButton); return row;
    }));
  }

  function showVersion(version) {
    visibleVersion = version;
    const image = version.image || buildSheet(version.fingers).toDataURL();
    $('design-image').src = image; $('download').href = image;
    $('design-title').textContent = version.title; $('design-description').textContent = version.description;
    $('design-result').hidden = false;
  }

  function addVersion({ image, title = '十指甲片方案', description = '', snapshot = fingers } = {}) {
    const version = { id: Date.now(), name: `V${(versions[0]?.number || 0) + 1}`, number: (versions[0]?.number || 0) + 1,
      fingers: structuredClone(snapshot), description, title, excluded: [...getPreferences().rejected], favorite: false };
    if (image) version.image = image;
    versions = [version, ...versions].slice(0, 15);
    fingers = structuredClone(snapshot); renderFingers(); updateSheet();
    if (!saveLocal('versions', versions)) {
      saveLocal('versions', versions.map(({ image: ignored, ...data }) => data));
    }
    showVersion(version); renderVersions();
  }

  function syncTryControls() {
    const overlay = overlays[Number($('try-finger').value)];
    tryControls.forEach(key => { $(`try-${key}`).value = ['x', 'y'].includes(key) ? overlay[key] * 100 : overlay[key]; });
  }

  $('try-finger').replaceChildren(...fingers.map((_, index) => new Option(fingerLabel(index), index)));
  $('try-finger').onchange = syncTryControls;
  tryControls.forEach(key => { $(`try-${key}`).oninput = event => {
    const overlay = overlays[Number($('try-finger').value)];
    overlay[key] = Number(event.target.value) / (['x', 'y'].includes(key) ? 100 : 1); overlay.visible = true;
    renderTry();
  }; });
  tryCanvas.onclick = event => {
    const overlay = overlays[Number($('try-finger').value)];
    [overlay.x, overlay.y] = canvasPosition(event, tryCanvas);
    overlay.visible = true; syncTryControls(); renderTry();
  };
  $('try-toggle').onclick = () => {
    original = !original;
    $('try-toggle').textContent = original ? '看试戴效果' : '看原图';
    $('try-toggle').setAttribute('aria-pressed', String(original)); renderTry();
  };
  $('photo-consent').onchange = () => {
    if ($('photo-consent').checked) return;
    photo = null; $('hand-upload').value = ''; $('try-editor').hidden = true;
    tryCanvas.width = 0; $('try-download').removeAttribute('href'); status('try-message');
  };
  $('hand-upload').onchange = async event => {
    if (!event.target.files.length) return;
    if (!$('photo-consent').checked) { event.target.value = ''; return status('try-message', '请先确认同意在本机处理照片。'); }
    try {
      photo = await loadPhoto(event.target.files[0]);
      const ratio = Math.min(1, 1200 / Math.max(photo.width, photo.height));
      tryCanvas.width = Math.round(photo.width * ratio); tryCanvas.height = Math.round(photo.height * ratio);
      $('try-editor').hidden = false; syncTryControls(); renderTry();
      status('try-message', '选择手指后，点击照片上的甲面定位，再微调大小和旋转。');
    } catch (error) { status('try-message', error.message); }
  };

  $('try-detect').onclick = async () => {
    const button = $('try-detect'); button.disabled = true;
    try {
      const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
      const { FilesetResolver, HandLandmarker } = await import(`${cdn}/vision_bundle.mjs`);
      const vision = await FilesetResolver.forVisionTasks(`${cdn}/wasm`);
      const detector = await HandLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task' }, runningMode: 'IMAGE', numHands: 2 });
      let result;
      try { if (photo) result = detector.detect(photo); }
      finally { detector.close(); }
      if (!result?.landmarks.length) return status('try-message', '没有识别到手部，请手动定位甲片。');
      overlays.forEach(overlay => { overlay.visible = false; });
      result.landmarks.forEach((hand, handIndex) => {
        const offset = result.handedness?.[handIndex]?.[0]?.categoryName === 'Right' ? 5 : 0;
        [4, 8, 12, 16, 20].forEach((tip, index) => {
          const point = hand[tip]; const base = hand[tip - 1];
          const dx = (point.x - base.x) * tryCanvas.width; const dy = (point.y - base.y) * tryCanvas.height;
          overlays[offset + index] = { x: base.x * .32 + point.x * .68, y: base.y * .32 + point.y * .68, angle: Math.atan2(dx, -dy) * 180 / Math.PI, scale: Math.max(16, Math.min(80, Math.hypot(dx, dy) * 490 / tryCanvas.width)), visible: true };
        });
      });
      syncTryControls(); renderTry(); status('try-message', '已按指尖关键点定位。请核对左右手并调整各甲片。');
    } catch { status('try-message', '自动定位模型暂时不可用，仍可点击照片手动调整。'); }
    finally { button.disabled = false; }
  };

  addColorCards({ getFinger: () => fingers[focused], update: () => { renderFingers(); updateSheet(); }, status });
  $('apply-preferences').onclick = () => {
    const { selected, fused, rejected } = getPreferences();
    fingers = applyTags(fingers, [...selected, ...fused].filter(tag => !rejected.includes(tag)));
    renderFingers(); updateSheet();
  };
  $('save-version').onclick = () => addVersion({ description: $('custom-input').value });
  $('save-design').onclick = () => {
    const version = visibleVersion;
    if (!version) return;
    version.favorite = !version.favorite;
    saveLocal('versions', versions); renderVersions();
    status('draw-message', version.favorite ? `${version.name} 已收藏。` : `${version.name} 已取消收藏。`);
  };
  const sheet = () => buildSheet(fingers, getPreferences().rejected, $('custom-input').value, true);
  $('export-png').onclick = () => downloadImage(sheet().toDataURL(), 'NailMuse-美甲制作单.png');
  $('export-pdf').onclick = () => {
    const printView = window.open('', '_blank');
    if (!printView) return status('export-message', '浏览器阻止了打印窗口，请允许弹窗后重试。');
    printView.document.title = 'NailMuse 美甲制作单';
    const image = printView.document.createElement('img'); image.alt = 'NailMuse 美甲制作单'; image.style.width = '100%';
    image.onload = () => printView.print(); image.src = sheet().toDataURL(); printView.document.body.append(image);
  };
  $('share-design').onclick = async () => {
    try {
      const url = new URL(location.pathname, location.origin);
      url.hash = new URLSearchParams({ design: JSON.stringify({ fingers, excluded: getPreferences().rejected, description: $('custom-input').value }) }).toString();
      if (url.href.length > 16000) return status('export-message', '画板图层较多，可导出 PNG 或 PDF 分享成品。');
      await navigator.clipboard.writeText(url.href); status('export-message', '已复制十指设计链接。');
    } catch { status('export-message', '无法写入剪贴板，请导出制作单。'); }
  };
  let sharedExclusions = [];
  try {
    const shared = JSON.parse(new URLSearchParams(location.hash.slice(1)).get('design') || 'null');
    const loaded = parseFingers(shared?.fingers);
    if (loaded) {
      fingers = loaded;
      $('custom-input').value = typeof shared.description === 'string' ? shared.description.slice(0, 400) : '';
      sharedExclusions = Array.isArray(shared.excluded) ? shared.excluded.filter(tag => typeof tag === 'string').slice(0, 24) : [];
      requestAnimationFrame(() => $('custom').scrollIntoView());
    }
  } catch { /* Invalid share links leave the current session intact. */ }
  paintboard = createPaintboard({ fingerLabel, drawPlate, selected: () => focused, fingers: () => fingers, status,
    chooseFinger(index) { focused = index; renderFingers(); },
    change(items) { items.forEach(({ index, item }) => { fingers[index] = item; }); renderFingers(); updateSheet(); },
    save() { addVersion({ title: '手绘十指方案', description: $('custom-input').value || '从画板保存的手绘和素材搭配。' }); }
  });
  renderFingers(); renderVersions(); updateSheet();
  return { addVersion, sharedExclusions, fingers: () => structuredClone(fingers), savedVersions: () => versions.filter(version => version.favorite) };
}

function addColorCards({ getFinger, update, status }) {
  const canvas = $('swatch-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const section = canvas.closest('details');
  const set = document.createElement('select'); set.setAttribute('aria-label', '内置参考色卡');
  const sourceCards = [['one', '48 色示意板'], ['two', '综合色板'], ['three', '东方美学系列'], ['four', '陶瓷猫眼 01–08'], ['cat-eye', '实拍猫眼色板'], ['shapes', '甲型与长度对照']];
  for (const [key, label] of [['', '选择参考图'], ['generic', 'NailMuse 通用色系'], ...(staticSite ? [] : sourceCards)]) set.add(new Option(label, key));
  section.querySelector('.toolbar').prepend(set);
  function loadCard(image) {
    const scale = Math.min(1, 1120 / image.width);
    canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height); canvas.hidden = false;
  }
  set.onchange = async () => {
    if (!set.value) { canvas.hidden = true; return; }
    if (set.value === 'generic') {
      canvas.width = 580; canvas.height = 244;
      ctx.fillStyle = '#fcf8f5'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      Object.entries(colors).forEach(([name, color], index) => {
        const x = 14 + (index % 7) * 80; const y = 12 + Math.floor(index / 7) * 113;
        ctx.fillStyle = color; ctx.fillRect(x, y, 66, 75);
        ctx.font = '13px sans-serif'; ctx.fillStyle = '#522b39'; ctx.fillText(name, x, y + 94);
      });
      $('swatch-code').value = ''; canvas.hidden = false; return;
    }
    const image = new Image(); image.src = imageURL(`/assets/swatch-${set.value}.webp`);
    try { await image.decode(); loadCard(image); $('swatch-code').value = ''; }
    catch { status('draw-message', '参考图暂时无法加载。'); }
  };
  $('swatch-upload').onchange = async event => {
    if (!event.target.files.length) return;
    try { loadCard(await loadPhoto(event.target.files[0])); set.value = ''; $('swatch-code').value = ''; }
    catch (error) { status('draw-message', error.message); }
  };
  $('swatch-code').onchange = () => {
    if (getFinger().locked) return;
    getFinger().code = $('swatch-code').value.trim(); update();
  };
  canvas.onclick = event => {
    if (set.value === 'shapes') return;
    const item = getFinger();
    if (item.locked) return status('draw-message', '当前手指已锁定。');
    const [x, y] = canvasPosition(event, canvas);
    if (set.value === 'generic') {
      const column = Math.floor((x * 580 - 14) / 80); const row = Math.floor((y * 244 - 12) / 113);
      const color = column >= 0 && column < 7 && row >= 0 && row < 2 ? Object.values(colors)[row * 7 + column] : '';
      if (color) { item.color = color; item.code = $('swatch-code').value.trim(); update(); }
      return;
    }
    const size = Math.min(7, canvas.width, canvas.height);
    const pixels = ctx.getImageData(Math.min(canvas.width - size, Math.max(0, x * canvas.width - 3)), Math.min(canvas.height - size, Math.max(0, y * canvas.height - 3)), size, size).data;
    const values = [0, 1, 2].map(channel => {
      const samples = Array.from({ length: size ** 2 }, (_, index) => pixels[index * 4 + channel]).sort((a, b) => a - b);
      return samples[Math.floor(samples.length / 2)].toString(16).padStart(2, '0');
    });
    item.color = `#${values.join('')}`;
    if (set.value === 'four') {
      const column = [52, 118, 185, 253].findIndex(center => Math.abs(x * 304 - center) < 24);
      const row = [119, 226].findIndex(center => Math.abs(y * 304 - center) < 34);
      if (column >= 0 && row >= 0) { item.code = `陶瓷猫眼 ${String(row * 4 + column + 1).padStart(2, '0')}`; item.finish = '猫眼'; $('swatch-code').value = item.code; }
    } else item.code = $('swatch-code').value.trim();
    update();
  };
}
