import { guide, pairings } from './knowledge.mjs';

export const samples = [
  '浅紫色猫眼，杏仁甲，带一点细闪，日常也能戴',
  '奶白底色，短方圆甲，干净通勤，想加一点珍珠',
  '春天的鼠尾草绿，细法式，只有无名指有小花',
  '秋冬显白的酒红色，短甲，想要透亮的果冻感',
  '度假用的雾蓝色美甲，水波纹，点缀一点银箔'
];

export const references = [
  ['velvet', '暮紫丝绒猫眼', ['浅紫色', '猫眼', '细闪', '杏仁甲', '通透感', '亮面', '长甲']],
  ['hero-rose', '蔷薇酒红猫眼', ['酒红色', '裸粉色', '猫眼', '细闪', '椭圆甲', '亮面', '中短甲']],
  ['pearl-pink', '珍珠奶杏', ['裸粉色', '珍珠', '果冻感', '通透感', '杏仁甲', '长甲', '亮面']],
  ['mist', '雾蓝水波纹', ['雾蓝色', '水波纹', '银箔', '杏仁甲', '长甲', '亮面']],
  ['wine', '红酒果冻甲', ['酒红色', '果冻感', '通透感', '长甲', '椭圆甲', '亮面']],
  ['sage', '鼠尾草绿法式', ['鼠尾草绿', '法式', '小花', '裸粉色', '杏仁甲', '亮面', '长甲']],
  ['glaze', '奶咖珍珠光', ['奶咖色', '奶白色', '珍珠光', '通透感', '杏仁甲', '亮面', '长甲']]
].map(([id, title, tags]) => ({ id, title, tags, image: `/assets/${id}.webp`, source: 'AI 示例图库', license: '项目原创 AI 素材', allowGeneration: true }));

export const aliases = {
  '浅紫色': ['浅紫', '淡紫', '香芋', '薰衣草', 'lavender'], '奶白色': ['奶白', '乳白', '白色', 'milky white'], '奶咖色': ['奶咖', '奶茶', '棕色', '咖啡', 'brown'],
  '裸粉色': ['裸粉', '浅粉', '粉色', 'pink'], '鼠尾草绿': ['鼠尾草', '橄榄绿', '绿色', 'green'], '雾蓝色': ['雾蓝', '蓝色', 'baby blue', 'blue'],
  '酒红色': ['酒红', '红色', 'bordeaux', 'red'], '黑色': ['黑色', '黑底', 'black'], '银色': ['银色', '银底', 'silver'], '橙色': ['橙色', '橘色', 'orange'], '黄色': ['黄色', '奶黄', 'yellow'],
  '短甲': ['短甲', '短款', 'short'], '方圆甲': ['方圆', '方甲', 'squoval'], '杏仁甲': ['杏仁', 'almond'], '圆甲': ['圆甲', 'round'], '椭圆甲': ['椭圆', 'oval'], '长甲': ['长甲', '长款'],
  '猫眼': ['猫眼', '丝绒', 'cat eye'], '细闪': ['闪', '亮片', 'glitter'], '通透感': ['通透', '透亮', '轻盈'], '哑光': ['哑光', '磨砂', 'matte'],
  '银箔': ['银箔', '金属箔'], '珍珠光': ['珍珠光', '贝母', '珠光'], '珍珠': ['珍珠', 'pearl'], '法式': ['法式', 'french'], '小花': ['小花', '碎花', 'flower'],
  '蝴蝶结': ['蝴蝶结', 'bow'], '渐变': ['渐变', 'ombre'], '跳色': ['跳色', '撞色'], '水波纹': ['水波', '大理石', 'marble'], '果冻感': ['果冻', 'jelly'],
  '日常通勤': ['通勤', '日常', '上班', '办公室', 'office'], '约会': ['约会', '浪漫'], '度假': ['度假', '旅行', '海边'], '显白': ['显白', '提亮'],
  '春夏': ['春天', '春夏', '夏天', '春日'], '秋冬': ['秋天', '秋冬', '冬天', '冬季'], '极简': ['极简', '低调', '干净', '简约', 'minimal'],
  '水钻': ['水钻', '钻石', '钻饰', 'rhinestone'], '亮面': ['亮面', '光泽'], '复古': ['复古', 'retro'], '温柔': ['温柔', '柔和'], '中短甲': ['中短'], '樱桃红': ['樱桃红'], '红棕色': ['红棕'], '立体装饰': ['立体装饰', '立体造型'], '星星': ['星星', '星光'], '线条': ['线条', '金线', '银线'], '高级感': ['高级']
};

const negation = /(?:不想要|不喜欢|不要|不用|不做|去掉|取消|避免|不加|无(?!名指)|不带)([^。！；，、\n,;]+)/g;

export function exclusions(text) {
  return [...new Set([...text.matchAll(negation)].flatMap(([, detail]) => /^(?:太长|过长)/.test(detail.trim()) ? ['长甲'] : matchTags(detail)))];
}

export function positiveText(text) { return text.replace(negation, ' '); }

export function matchTags(text) {
  const lower = positiveText(text).toLowerCase();
  const generic = Object.entries(aliases).filter(([, words]) => words.some(word => {
    const index = lower.indexOf(word);
    return index >= 0 && !/(?:不想要|不要|不用|不做|去掉|取消|避免|不加|无|不带)\s*$/.test(lower.slice(0, index));
  })).map(([tag]) => tag);
  const specific = guide.flatMap(([, , tags]) => tags.filter(tag => lower.includes(tag.toLowerCase())));
  if (specific.some(tag => /^短(?:圆|方圆)甲$/.test(tag))) generic.push('短甲');
  return [...new Set([...specific, ...generic])];
}

export function suggestLocally(idea) {
  const matched = matchTags(idea);
  const rejected = exclusions(idea);
  const related = rankReferences(idea, matched).slice(0, 2).flatMap(item => item.tags);
  const basics = ['日常通勤', '通透感', '极简', '短甲', '方圆甲', '杏仁甲', '细闪', '跳色', '渐变', '显白', '法式', '哑光'];
  const suggested = matched.flatMap(tag => pairings[tag] || []);
  const tags = [...new Set([...rejected, ...matched, ...suggested, ...related, ...basics])].slice(0, 12);
  return { tags, rejected, selected: matched.filter(tag => !rejected.includes(tag)).slice(0, 5), base: idea, mode: 'local' };
}

export function compilePrompt(base, tags) {
  const detail = tags.length ? `设计偏好：${tags.join('、')}。` : '';
  return [base.trim().replace(/[。！？；，\s]+$/, '') + '。', detail, '五指风格统一，保留甲面细节，呈现自然光下的美甲近景。'].filter(Boolean).join(' ');
}

export function rankReferences(idea, tags, rejected = [], items = references, preferences = [], similarity = new Map()) {
  const ideaTags = matchTags(idea);
  const tokens = new Set([...tags, ...ideaTags, ...matchTags(preferences.join(' '))]);
  const score = item => item.tags.reduce((sum, tag) => sum + (tags.includes(tag) ? 3 : 0) + (ideaTags.includes(tag) ? 1 : 0) + (tokens.has(tag) ? .2 : 0), 0) + (similarity.get(item.id) || 0) * 4;
  const pool = items.filter(item => !item.tags.some(tag => rejected.some(excluded => tag === excluded || matchTags(tag).includes(excluded)))).sort((a, b) => score(b) - score(a));
  const ranked = [];
  const seen = new Set();
  while (pool.length && ranked.length < 8) {
    const index = pool.findIndex(item => !seen.has(item.tags[0]));
    const [item] = pool.splice(Math.max(0, index), 1);
    ranked.push(item);
    seen.add(item.tags[0]);
  }
  return ranked;
}

export function searchTerms(idea, tags) {
  return [...(tags.length ? tags.slice(0, 6) : [positiveText(idea).trim().slice(0, 72)]), '美甲'].filter(Boolean).join(' ');
}

export function conflicts(tags) {
  const groups = [['短甲', '中短甲', '长甲'], ['方圆甲', '圆甲', '杏仁甲', '椭圆甲'], ['亮面', '哑光']];
  return groups.map(group => group.filter(tag => tags.includes(tag))).filter(group => group.length > 1);
}

export function makePrompts({ idea, base, selected, rejected }, parts = []) {
  const negative = rejected.length ? `明确排除：${rejected.join('、')}。` : '';
  const candidate = [...new Set(parts.flatMap(part => part.kept))].filter(tag => !rejected.includes(tag));
  const context = parts.map(part => `${part.title}：${part.kept.join('、') || '待定'}${part.removed.length ? `，该图略去${part.removed.join('、')}` : ''}${part.note ? `，${part.note}` : ''}`).join('；');
  return {
    search: searchTerms(idea, [...new Set([...selected, ...candidate])]),
    retrieval: [base, selected.length ? `偏好：${selected.join('、')}。` : '', negative, candidate.length ? `参考元素：${candidate.join('、')}。` : ''].filter(Boolean).join(' '),
    generation: [compilePrompt(base, selected), negative, context ? `灵感融合（候选，遵从明确偏好）：${context}。` : '', '左右手逐指说明，色彩和工艺保持可实际制作。'].filter(Boolean).join(' ')
  };
}
