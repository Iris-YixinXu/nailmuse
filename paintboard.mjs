import { catColors, ornaments, patterns, solidColors } from './paint-catalog.mjs';
import { drawSymbol } from './paint-art.mjs';

const $ = id => document.getElementById(id);
const categories = { solid: solidColors, cat: catColors, pattern: patterns, ornament: ornaments };
const plate = { x: 240, y: 177, width: 150, height: 264 };
const displayShade = id => `NM-${id}`;

export function createPaintboard({ fingerLabel, drawPlate, selected, fingers, chooseFinger, change, save, status }) {
  const canvas = $('paint-canvas');
  const ctx = canvas.getContext('2d');
  let category = 'solid';
  let tool = 'stroke';
  let sticker;
  let stroke;
  let pen;
  let frame;
  const undo = [];
  const redo = [];
  const activeItem = () => fingers()[selected()];

  $('paint-finger').replaceChildren(...fingers().map((_, index) => new Option(fingerLabel(index), index)));
  $('paint-finger').onchange = () => chooseFinger(Number($('paint-finger').value));

  function paint() {
    frame = undefined;
    const item = activeItem();
    const shown = stroke ? { ...item, layers: [...item.layers, stroke] } : item;
    const ground = ctx.createLinearGradient(0, 0, 480, 370);
    ground.addColorStop(0, '#fffaf1'); ground.addColorStop(1, '#f1dadd');
    ctx.fillStyle = ground; ctx.fillRect(0,0,480,370);
    ctx.fillStyle = '#ae7e901f';
    for (let y = 12; y < 370; y += 15) for (let x = 15; x < 480; x += 15) ctx.fillRect(x,y,1.1,1.1);
    ctx.shadowBlur = 24; ctx.shadowOffsetY = 11; ctx.shadowColor = '#8651655c';
    ctx.fillStyle = '#ffffff40'; ctx.beginPath(); ctx.ellipse(plate.x,plate.y,69,130,0,0,Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    drawPlate(ctx,plate.x,plate.y,plate.width,plate.height,shown);
    ctx.fillStyle = '#825167'; ctx.textAlign = 'center'; ctx.font = '13px system-ui'; ctx.fillText(fingerLabel(selected()),240,343);
  }

  function requestPaint() { frame ??= requestAnimationFrame(paint); }

  function sync() {
    const item = activeItem();
    $('paint-finger').value = selected();
    $('paint-shade').textContent = item.code || item.color.toUpperCase();
    $('paint-layers').textContent = `${item.layers.length} 层图案和笔迹${item.locked ? ' · 此指已锁定' : ''}`;
    $('paint-remove').disabled = item.locked || !item.layers.length;
    $('paint-undo').disabled = !undo.length;
    $('paint-redo').disabled = !redo.length;
    $('paint-duplicate').disabled = item.locked;
    $('paint-hint').textContent = item.locked ? '此指已锁定，可在十指设计中解锁。' : tool === 'erase' ? '拖动橡皮擦去图案和笔迹，底色会保留。' : sticker ? `点击甲面放置「${sticker.name}」。` : '用鼠标或手指在甲面上绘制。色号以 NM 开头的是站内参考色号。';
    $('paint-brush').setAttribute('aria-pressed', String(tool === 'stroke' && !sticker));
    $('paint-eraser').setAttribute('aria-pressed', String(tool === 'erase'));
    requestPaint();
  }

  function update(items) {
    if (!items.length) return;
    undo.push(items.map(({ index, item }) => ({ index, before: fingers()[index], after: item })));
    if (undo.length > 40) undo.shift();
    redo.length = 0;
    change(items); sync();
  }

  function restore(from, to, key) {
    const action = from.pop();
    if (!action) return;
    if (action.some(({ index }) => fingers()[index].locked)) {
      from.push(action); return status('paint-status', '操作涉及已锁定的手指，请先解锁。');
    }
    to.push(action);
    change(action.map(record => ({ index: record.index, item: record[key] })));
    sync();
  }

  function useMaterial(item) {
    if (category === 'solid' || category === 'cat') {
      if (activeItem().locked) return status('paint-status', '请先解锁当前手指。');
      const next = { ...activeItem(), color: item.color, code: displayShade(item.id), paintEffect: item.glow ? item.id : '', finish: item.glow ? '猫眼' : '亮面' };
      update([{ index: selected(), item: next }]);
      status('paint-status', `已应用 ${displayShade(item.id)} ${item.name}。`);
      return;
    }
    tool = 'stamp';
    sticker = { ...item, kind: category };
    sync(); renderPalette();
  }

  function materialButton(item) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'paint-material';
    const label = document.createElement('span'); label.textContent = item.name;
    if (category === 'solid' || category === 'cat') {
      const color = document.createElement('i');
      color.style.background = item.glow ? `linear-gradient(131deg, ${item.color} 29%, ${item.glow} 53%, ${item.color} 75%)` : item.color;
      const code = document.createElement('small'); code.textContent = displayShade(item.id);
      button.setAttribute('aria-label', `${displayShade(item.id)} ${item.name}`);
      button.append(color, label, code);
    } else {
      const preview = document.createElement('canvas'); preview.width = preview.height = 68; preview.setAttribute('aria-hidden','true');
      const ink = preview.getContext('2d'); ink.translate(34,34); ink.scale(53,53);
      drawSymbol(ink,category,item.id,$('paint-ink').value);
      button.setAttribute('aria-pressed',String(sticker?.id === item.id && sticker.kind === category));
      button.append(preview,label);
    }
    button.onclick = () => useMaterial(item);
    return button;
  }

  function renderPalette() {
    const choices = categories[category];
    $('paint-count').textContent = `${choices.length} 种`;
    $('paint-tabs').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.palette === category)));
    if (category !== 'pattern') $('paint-options').replaceChildren(...choices.map(materialButton));
    else {
      const fragment = document.createDocumentFragment();
      for (const label of new Set(choices.map(item => item.category))) {
        const heading = document.createElement('h4'); heading.textContent = label; fragment.append(heading);
        fragment.append(...choices.filter(item => item.category === label).map(materialButton));
      }
      $('paint-options').replaceChildren(fragment);
    }
  }

  function mousePosition(event, clip = true) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) * 480 / rect.width - plate.x) / plate.width + .5;
    const y = ((event.clientY - rect.top) * 370 / rect.height - plate.y) / plate.height + .5;
    return [x,y].map(value => Math.round((clip ? Math.min(1,Math.max(0,value)) : value)*1000)/1000);
  }

  function appendLayer(layer, index = selected()) {
    const item = fingers()[index];
    if (item.locked) return status('paint-status', '当前手指已锁定。');
    if (item.layers.length >= 100) return status('paint-status', '当前指甲已有 100 层，可先移除部分图层。');
    status('paint-status');
    update([{ index, item: { ...item, layers: [...item.layers, layer] } }]);
  }

  function place(x,y) {
    appendLayer({ kind: sticker.kind, id: sticker.id, x, y, size: Number($('paint-size').value) / 100, angle: Number($('paint-angle').value), fill: $('paint-fill').checked, color: $('paint-ink').value });
  }

  canvas.onpointerdown = event => {
    if (pen !== undefined || event.button !== 0) return;
    if (activeItem().locked) return status('paint-status','请先解锁当前手指。');
    const [x,y] = mousePosition(event, false);
    if (x < 0 || x > 1 || y < 0 || y > 1) return;
    if (tool === 'stamp' && sticker) return place(x,y);
    pen = event.pointerId; canvas.setPointerCapture(pen);
    stroke = { kind: tool, points: [[x,y]], color: $('paint-ink').value, size: Number($('paint-size').value) / 245 };
    requestPaint();
  };
  canvas.onpointermove = event => {
    if (event.pointerId !== pen || !stroke || stroke.points.length >= 240) return;
    const point = mousePosition(event); const prior = stroke.points.at(-1);
    if (Math.hypot(point[0]-prior[0],point[1]-prior[1]) < .012) return;
    stroke.points.push(point); requestPaint();
  };
  canvas.onpointerup = event => {
    if (event.pointerId !== pen) return;
    const layer = stroke; pen = undefined; stroke = undefined;
    if (layer) appendLayer(layer);
    requestPaint();
  };
  canvas.onpointercancel = () => { pen = undefined; stroke = undefined; requestPaint(); };
  canvas.onkeydown = event => {
    if (!sticker || !['Enter',' '].includes(event.key)) return;
    event.preventDefault(); place(.5,.5);
  };
  $('paint-tabs').onclick = event => { const key = event.target.closest('button')?.dataset.palette; if (key) { category = key; renderPalette(); } };
  $('paint-ink').onchange = renderPalette;
  $('paint-brush').onclick = () => { tool = 'stroke'; sticker = undefined; sync(); renderPalette(); };
  $('paint-eraser').onclick = () => { tool = 'erase'; sticker = undefined; sync(); renderPalette(); };
  $('paint-undo').onclick = () => restore(undo,redo,'before');
  $('paint-redo').onclick = () => restore(redo,undo,'after');
  $('paint-remove').onclick = () => {
    const item = activeItem();
    if (!item.locked && item.layers.length) update([{ index: selected(), item: { ...item, layers: item.layers.slice(0,-1) } }]);
  };
  $('paint-duplicate').onclick = () => {
    const { color, code, finish, layers, paintEffect } = activeItem();
    const makeCopies = fingers().flatMap((item,index) => item.locked || index === selected() ? [] : [{ index, item: { ...item, color,code,finish,layers:structuredClone(layers),paintEffect } }]);
    update(makeCopies); status('paint-status', `已复制到底色与图案可修改的 ${makeCopies.length} 个甲片。`);
  };
  $('paint-save').onclick = () => { save(); status('paint-status', '已保存到设计版本，可继续修改或导出制作单。'); };
  renderPalette(); sync();
  return { sync };
}
