function swatches(values, prefix) {
  return values.map(([name, color, glow], index) => ({ id: `${prefix}${String(index + 1).padStart(2, '0')}`, name, color, glow }));
}

export const solidColors = swatches([
  ['奶油白','#f2e6d1'],['米白','#ede0cf'],['杏仁奶','#ddb9a0'],['裸粉','#dcaaa7'],['豆沙粉','#b87889'],['芭蕾粉','#e6a4ba'],
  ['珊瑚粉','#e0807f'],['蜜桃橘','#e79571'],['柿子橙','#d26344'],['砖红','#a44b42'],['樱桃红','#b32945'],['正红','#af2638'],
  ['酒红','#6f283b'],['红棕','#773d34'],['奶茶','#bb9077'],['焦糖','#b07944'],['巧克力','#5e3a35'],['浅灰','#b8afb4'],
  ['炭黑','#292833'],['鹅黄','#f3d77d'],['芥末黄','#bfa447'],['青柠绿','#a7b458'],['鼠尾草绿','#87997a'],['松针绿','#396654'],
  ['深墨绿','#254940'],['薄荷绿','#95c6b9'],['海盐蓝','#92b4cc'],['牛仔蓝','#557693'],['克莱因蓝','#3458aa'],['深海蓝','#25324e'],
  ['香芋紫','#b496c6'],['雾紫','#887399'],['浆果紫','#713b68'],['石英灰','#918991'],['血色梅子','#8c3656'],['杏花橘','#edb497']
], 'S');

export const catColors = swatches([
  ['银雾','#8d8791','#fff5ec'],['香槟','#a27c64','#ffdfad'],['玫瑰灰','#93616e','#ffd4de'],['豆沙绒','#9d637a','#efbed0'],
  ['芋泥珠','#7e648f','#ebcbff'],['葡萄星尘','#4c345f','#bda5f7'],['银河蓝','#292f54','#9fc7ff'],['青金光','#294c7a','#7fd5ff'],
  ['孔雀青','#1b555b','#6ae2cf'],['松石绿','#2a684e','#acedd0'],['橄榄金','#68714a','#e5d678'],['黑金','#393336','#efc977'],
  ['蜜糖琥珀','#a46632','#ffcc7d'],['栗子丝绒','#795047','#fed3b7'],['蔷薇酒红','#76293e','#ffa9b0'],['红宝石','#8b2336','#ff6c8d'],
  ['青柠极光','#777c3d','#ddf28d'],['浅杏陶瓷','#b99b8e','#fff2ed'],['曜夜蓝紫','#313452','#b399ff'],['冷白珍珠','#aca5ac','#ffffff'],
  ['雾蓝丝绒','#63738e','#c8e3ff'],['炼乳粉','#bf849c','#ffe1f0']
], 'C');

const patternGroups = [
  ['纹理', [ ['leopard','豹纹'], ['cow','奶牛纹'], ['zebra','斑马纹'], ['dots','波点'], ['plaid','格纹'], ['stripes','条纹'], ['marble','大理石纹'], ['shell','贝壳纹'] ]],
  ['Q 版动物', [ ['cat','小猫'], ['bunny','小兔'], ['bear','小熊'], ['frog','小青蛙'], ['chick','小黄鸡'], ['fox','小狐狸'], ['panda','大熊猫'] ]],
  ['Q 版植物', [ ['daisy','小雏菊'], ['tulip','郁金香'], ['cactus','小仙人掌'], ['leaf','小叶子'], ['cherry','双樱桃'], ['mushroom','小蘑菇'] ]],
  ['Q 版人物', [ ['girl','齐刘海女孩'], ['boy','圆脸男孩'], ['bun','丸子头'], ['glasses','眼镜同学'], ['hat','戴帽小人'] ]],
  ['小图形', [ ['heart','爱心'], ['star','小星星'], ['bow','蝴蝶结'] ]]
];

export const patterns = patternGroups.flatMap(([category, items]) => items.map(([id, name]) => ({ id, name, category })));
export const ornaments = [
  ['diamond','透明圆钻','#d6dfed'], ['pink-gem','粉色方钻','#f090b6'], ['blue-gem','雾蓝水滴钻','#7bb8d2'], ['aurora-gem','极光碎钻','#beb3ee'],
  ['silver-glitter','银色细闪粉','#cfced7'], ['gold-glitter','香槟金闪粉','#dfb566'], ['rose-glitter','玫瑰闪粉','#e197a9'], ['silver-shards','银色碎钻','#d6d9de'],
  ['gold-shards','金箔碎片','#dcb362'], ['pearl','白珍珠','#f2ddc8'], ['gold-star','星形金属片','#edc178'], ['crystal-heart','水晶爱心','#ed9bb6']
].map(([id, name, color]) => ({ id, name, color }));

export const catColorMap = new Map(catColors.map(item => [item.id, item]));
export const patternMap = new Map(patterns.map(item => [item.id, item]));
export const ornamentMap = new Map(ornaments.map(item => [item.id, item]));
