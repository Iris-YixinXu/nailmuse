import { ornamentMap, patternMap } from './paint-catalog.mjs';

const colorPattern = /^#[0-9a-f]{6}$/i;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const number = (value, fallback, min, max) => Number.isFinite(value) ? clamp(value, min, max) : fallback;

export function cleanLayers(layers) {
  if (!Array.isArray(layers)) return [];
  return layers.slice(0, 100).flatMap(layer => {
    if (!layer || typeof layer !== 'object') return [];
    if (['stroke', 'erase'].includes(layer.kind)) {
      const points = Array.isArray(layer.points) ? layer.points.slice(0, 240).filter(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)).map(([x, y]) => [clamp(x, 0, 1), clamp(y, 0, 1)]) : [];
      if (!points.length) return [];
      return [{ kind: layer.kind, color: colorPattern.test(layer.color) ? layer.color : '#652b41', size: number(layer.size, .05, .006, .42), points }];
    }
    if (!(layer.kind === 'pattern' && patternMap.has(layer.id)) && !(layer.kind === 'ornament' && ornamentMap.has(layer.id))) return [];
    return [{ kind: layer.kind, id: layer.id, x: number(layer.x, .5, 0, 1), y: number(layer.y, .5, 0, 1), size: number(layer.size, .3, .065, .78),
      angle: number(layer.angle, 0, -180, 180), fill: layer.fill === true, color: colorPattern.test(layer.color) ? layer.color : '#652b41' }];
  });
}

function oval(ctx, x, y, rx, ry, color, angle = 0) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2); ctx.fill();
}

function polygon(ctx, points, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(...points[0]);
  points.slice(1).forEach(point => ctx.lineTo(...point)); ctx.closePath(); ctx.fill();
}

function path(ctx, color, width, draw) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); draw(ctx); ctx.stroke();
}

function star(ctx, color) {
  polygon(ctx, Array.from({ length: 10 }, (_, index) => {
    const angle = index * Math.PI / 5 - Math.PI / 2;
    const radius = index % 2 ? .22 : .49;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  }), color);
}

function heart(ctx, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, .4);
  ctx.bezierCurveTo(-.8, -.14, -.35, -.62, 0, -.27); ctx.bezierCurveTo(.35, -.62, .8, -.14, 0, .4); ctx.fill();
}

function texture(ctx, id, color) {
  if (id === 'plaid' || id === 'stripes') {
    for (let ix = -2; ix <= 2; ix++) {
      path(ctx, color, ix % 2 ? .034 : .058, p => { p.moveTo(ix * .21, -.49); p.lineTo(ix * .21, .49); });
      if (id === 'plaid') path(ctx, '#f0bdc6', .039, p => { p.moveTo(-.49, ix * .21); p.lineTo(.49, ix * .21); });
    }
    return;
  }
  if (['zebra','marble','shell'].includes(id)) {
    for (let ix = -2; ix <= 2; ix++) path(ctx, id === 'shell' ? '#fff4e9' : color, id === 'zebra' ? .063 : .024, p => {
      p.moveTo(ix * .17, -.53); p.bezierCurveTo(ix * .13 - .2, -.12, ix * .21 + .23, .12, ix * .15, .53);
    });
    return;
  }
  for (let index = 0; index < 11; index++) {
    const x = ((index * 37 + 10) % 89) / 100 - .44;
    const y = ((index * 53 + 3) % 83) / 100 - .43;
    if (id === 'dots') oval(ctx, x, y, .04, .04, color);
    else if (id === 'cow') oval(ctx, x, y, .12, .059 + (index % 3) * .028, color, index * .97);
    else {
      oval(ctx, x, y, .052, .036, '#c28b64', index * .46);
      path(ctx, color, .04, p => p.ellipse(x, y, .084, .056, index * .46, .35, Math.PI * 1.76));
    }
  }
}

function smile(ctx, x, y, color = '#352331') {
  path(ctx, color, .023, p => { p.moveTo(x - .05, y); p.quadraticCurveTo(x, y + .067, x + .05, y); });
}

function animal(ctx, id) {
  const fur = {cat:'#df9c70',bunny:'#f8ddd6',bear:'#b47856',frog:'#84af72',chick:'#f6c85b',fox:'#e48051',panda:'#f8f2e6'}[id];
  if (['cat','fox'].includes(id)) {
    polygon(ctx, [[-.38,-.1],[-.32,-.46],[-.07,-.21]], fur); polygon(ctx, [[.38,-.1],[.32,-.46],[.07,-.21]], fur);
    polygon(ctx, [[-.29,-.20],[-.29,-.40],[-.14,-.22]], '#f8b5ab'); polygon(ctx, [[.29,-.20],[.29,-.40],[.14,-.22]], '#f8b5ab');
  } else if (id !== 'chick') {
    const high = id === 'bunny' ? -.28 : -.19;
    const ear = id === 'panda' ? '#4b3c42' : fur;
    oval(ctx, -.23, high, .108, id === 'bunny' ? .22 : .105, ear, -.18);
    oval(ctx, .23, high, .108, id === 'bunny' ? .22 : .105, ear, .18);
  }
  oval(ctx, 0, .04, .36, .28, fur);
  if (['panda','fox','bear'].includes(id)) {
    oval(ctx, -.13, .07, .083, .083, id === 'panda' ? '#4b3c42' : '#f0bea0');
    oval(ctx, .13, .07, .083, .083, id === 'panda' ? '#4b3c42' : '#f0bea0');
  }
  oval(ctx, -.13, .058, .027, .034, '#392632'); oval(ctx, .13, .058, .027, .034, '#392632');
  oval(ctx, -.22, .15, .053, .028, '#f39ca1'); oval(ctx, .22, .15, .053, .028, '#f39ca1');
  if (id === 'chick') polygon(ctx, [[-.08,.12],[.08,.12],[0,.20]], '#da7745');
  else smile(ctx, 0, .143);
}

function person(ctx, id) {
  const hair = { girl:'#50303d', boy:'#694136', bun:'#512b3e', glasses:'#85564b', hat:'#53333d' }[id];
  if (id === 'bun') oval(ctx, .08, -.37, .14, .10, hair);
  oval(ctx, 0, -.03, .35, id === 'boy' ? .32 : .37, hair);
  oval(ctx, 0, .052, .255, .257, '#f3bd99');
  oval(ctx, -.135, -.129, .162, .083, hair, -.14);
  oval(ctx, .12, -.143, .145, .079, hair, .21);
  if (id === 'hat') {
    oval(ctx, 0, -.278, .353, .087, '#a94462'); oval(ctx, 0, -.322, .22, .087, '#a94462');
  }
  oval(ctx, -.105, .065, .024, .033, '#4d3038'); oval(ctx, .105, .065, .024, .033, '#4d3038');
  if (id === 'glasses') path(ctx, '#71385e', .021, p => { p.ellipse(-.105,.064,.060,.054,0,0,7); p.moveTo(.042,.064); p.ellipse(.105,.064,.060,.054,0,0,7); p.moveTo(-.047,.06); p.lineTo(.047,.06); });
  oval(ctx, -.17, .13, .042, .024, '#e68c8b'); oval(ctx, .17, .13, .042, .024, '#e68c8b'); smile(ctx, 0, .162);
}

function plant(ctx, id) {
  const stem = '#5c874e';
  if (id === 'cactus') {
    oval(ctx, 0, -.08, .145, .294, '#76a665'); oval(ctx, -.17, -.045, .079, .145, '#76a665', -.45);
    oval(ctx, .166, -.112, .069, .14, '#8cb172', .42);
    polygon(ctx, [[-.235,.16],[.235,.16],[.18,.42],[-.18,.42]], '#ca777a'); return;
  }
  if (id === 'mushroom') {
    oval(ctx, 0,.18,.12,.24,'#ebcbac'); oval(ctx,0,-.09,.35,.24,'#bb5268');
    oval(ctx,-.16,-.1,.055,.046,'#fff1e2'); oval(ctx,.097,-.19,.056,.044,'#fff1e2'); oval(ctx,.19,-.024,.057,.043,'#fff1e2'); return;
  }
  path(ctx, stem, .04, p => { p.moveTo(0,.42); p.quadraticCurveTo(.10,.1,0,-.22); });
  oval(ctx,-.14,.21,.157,.068,stem,.39); oval(ctx,.142,.15,.148,.067,'#8fb86e',-.42);
  if (id === 'leaf') { oval(ctx, -.035,-.14,.19,.08,'#a0b284',-.7); return; }
  if (id === 'cherry') { oval(ctx,-.189,.21,.137,.122,'#bb4262'); oval(ctx,.2,.13,.131,.131,'#d2677a'); return; }
  if (id === 'tulip') {
    oval(ctx,0,-.18,.23,.20,'#d47791'); oval(ctx,-.102,-.23,.113,.178,'#e38e9d',-.33); oval(ctx,.102,-.23,.113,.178,'#e38e9d',.33); return;
  }
  for (let index = 0; index < 7; index++) {
    const a = index * Math.PI * 2 / 7;
    oval(ctx,Math.cos(a)*.168,-.18+Math.sin(a)*.168,.146,.073,'#fff4dc',a);
  }
  oval(ctx,0,-.18,.088,.088,'#d69d53');
}

function decoration(ctx, id, color) {
  if (id.includes('glitter') || id.includes('shards') || id === 'aurora-gem') {
    const count = id.includes('glitter') ? 27 : 11;
    for (let index = 0; index < count; index++) {
      const x = (index * 53 % 87) / 100 - .42; const y = (index * 37 % 91) / 100 - .45;
      if (id.includes('glitter')) oval(ctx,x,y,.013 + (index % 4)*.007,.012 + (index % 4)*.007,index % 3 ? color : '#fff7e9');
      else polygon(ctx,[[x-.046,y],[x-.012,y-.063],[x+.048,y-.018],[x+.03,y+.048]],index % 3 ? color : '#fffaff');
    }
    return;
  }
  if (id === 'gold-star') { star(ctx, color); return; }
  if (id === 'crystal-heart') { heart(ctx, color); oval(ctx,-.142,-.19,.07,.024,'#fff9f8',-.58); return; }
  if (id === 'pearl') {
    const light = ctx.createRadialGradient(-.12,-.15,.02,0,0,.41);
    light.addColorStop(0,'#fffefa'); light.addColorStop(.38,'#fff4e3'); light.addColorStop(1,'#b28f84');
    oval(ctx,0,0,.40,.40,light); return;
  }
  const corners = id === 'pink-gem' ? [[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]] : id === 'blue-gem' ? [[0,-.47],[.32,.03],[.22,.35],[-.22,.35],[-.32,.03]] : Array.from({length:8},(_,i) => [Math.cos(i*Math.PI/4)*.42,Math.sin(i*Math.PI/4)*.42]);
  polygon(ctx,corners,color);
  corners.forEach((point,index) => polygon(ctx,[[0,0],point,corners[(index+1)%corners.length]],index % 3 === 0 ? '#fff9f6' : index % 3 === 1 ? '#ffffff66' : '#79668f55'));
  oval(ctx,-.11,-.15,.09,.025,'#ffffff',-.55);
}

export function drawSymbol(ctx, kind, id, color) {
  if (kind === 'ornament') return decoration(ctx, id, ornamentMap.get(id)?.color || color);
  const category = patternMap.get(id)?.category;
  if (category === '纹理') return texture(ctx, id, color);
  if (category === 'Q 版动物') return animal(ctx, id);
  if (category === 'Q 版植物') return plant(ctx, id);
  if (category === 'Q 版人物') return person(ctx, id);
  if (id === 'heart') return heart(ctx, color);
  if (id === 'star') return star(ctx, color);
  oval(ctx,-.22,0,.23,.16,color,.32); oval(ctx,.22,0,.23,.16,color,-.32);
  polygon(ctx,[[-.08,.04],[-.28,.39],[0,.23],[.28,.39],[.08,.04]],color); oval(ctx,0,0,.08,.10,'#f5c1cd');
}

export function renderLayers(ctx, layers, width, height) {
  if (!layers?.length) return;
  const surface = document.createElement('canvas');
  const transform = ctx.getTransform();
  const ratio = Math.min(2, Math.max(1, Math.hypot(transform.a, transform.b)));
  surface.width = Math.max(1, Math.ceil(width * ratio)); surface.height = Math.max(1, Math.ceil(height * ratio));
  const brush = surface.getContext('2d');
  brush.scale(ratio, ratio);
  for (const layer of layers) {
    if (['stroke','erase'].includes(layer.kind)) {
      brush.globalCompositeOperation = layer.kind === 'erase' ? 'destination-out' : 'source-over';
      const size = layer.size * width;
      const [x, y] = layer.points[0];
      if (layer.points.length === 1) oval(brush,x*width,y*height,size/2,size/2,layer.color);
      else path(brush,layer.color,size,p => { p.moveTo(x*width,y*height); layer.points.slice(1).forEach(([px,py]) => p.lineTo(px*width,py*height)); });
      brush.globalCompositeOperation = 'source-over';
      continue;
    }
    const stamp = (x,y) => {
      brush.save(); brush.translate(x,y); brush.rotate(layer.angle * Math.PI / 180); brush.scale(width * layer.size,width * layer.size);
      drawSymbol(brush,layer.kind,layer.id,layer.color); brush.restore();
    };
    if (layer.fill) {
      const gap = Math.max(9, layer.size * width * .94);
      for (let y = gap / 2; y < height + gap / 2; y += gap) for (let x = gap / 2; x < width + gap / 2; x += gap) stamp(x,y);
    } else stamp(layer.x * width, layer.y * height);
  }
  ctx.drawImage(surface, -width / 2, -height / 2, width, height);
}
