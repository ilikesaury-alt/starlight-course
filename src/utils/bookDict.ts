// 逐词中文释义词典（绘本原文 + 主课原文 共用）
// 小写、去标点后的词形 → 中文；覆盖 Fly Guy 各书高频词 + 每本核心词 + 全本生词 + Starlight 主课基础词汇。
// 由 scripts 从 StoryPage 抽取并归一化，供 StoryPage / LessonPreview 复用。

import { FROG_DICT } from '@/data/frogDict'
import { WINNIE_DICT } from '@/data/winnieDict'

export const BOOK_WORD_ZH: Record<string, string> = {
  // 通用绘本词典(小写、去标点词形 → 中文)；覆盖 Fly Guy 各书高频词 + 每本核心词 + 全本生词。
  'a': "一个", 'about': "关于", 'above': "在…上面", 'action': "行动", 'adventures': "冒险(复数)", 'after': "在…之后",
  'again': "再次", 'agreed': "同意了", 'agreedbest': "最好地同意了", 'ahead': "向前", 'air': "空气", 'airplane': "飞机",
  'alien': "外星人", 'all': "全部", 'almost': "几乎", 'also': "也", 'always': "总是", 'am': "是",
  'amazing': "令人惊叹的", 'an': "一个", 'and': "和", 'angry': "生气的", 'another': "另一个", 'answer': "回答",
  'answered': "回答(过去)", 'any': "任何", 'anything': "任何东西", 'anyway': "无论如何", 'approved': "批准了", 'are': "是",
  'arent': "不是吗(aren't)", 'armpits': "腋下", 'around': "在…周围", 'arrived': "到了", 'art': "艺术", 'as': "当；像",
  'ask': "问", 'asked': "问(过去)", 'asleep': "睡着了", 'at': "在", 'ate': "吃(过去)", 'award': "奖",
  'away': "离开", 'awww': "啊(感叹)", 'baby': "宝宝", 'back': "回来；后面", 'backpack': "背包", 'backstroke': "仰泳",
  'backward': "向后", 'bad': "坏的", 'balance': "平衡", 'ball': "球", 'bath': "洗澡", 'bathtub': "浴缸",
  'be': "是", 'beach': "海滩", 'beautiful': "美丽的", 'became': "成为(过去)", 'because': "因为", 'become': "成为",
  'bed': "床", 'before': "在…之前", 'began': "开始(过去)", 'begin': "开始", 'behind': "在…后面", 'being': "存在",
  'bell': "铃铛", 'bench': "长椅", 'best': "最好的", 'between': "在…之间", 'big': "大的",
  'biggest': "最大的", 'bike': "自行车", 'bird': "鸟", 'birdbath': "鸟澡盆", 'bit': "一点", 'bizzy': "忙碌的(busy)",
  'black': "黑色的", 'blew': "吹了", 'blue': "蓝色的", 'boat': "船", 'boink': "哐(撞击声)", 'bolt': "闪电",
  'bone': "骨头", 'booger': "鼻屎", 'book': "书", 'bored': "无聊的", 'boss': "老板", 'both': "两者都",
  'bottom': "底部", 'bought': "买(过去)", 'bounce': "弹跳", 'bow': "鞠躬", 'bowed': "鞠躬(过去)", 'bowl': "碗",
  'box': "盒子", 'boy': "男孩", 'brains': "大脑(复数)", 'brave': "勇敢的", 'break': "打破", 'breakfast': "早餐",
  'bring': "带来", 'broke': "打破(过去)", 'brother': "兄弟", 'brought': "带来(过去)", 'brown': "棕色的", 'brush': "刷子",
  'brushes': "刷子(复数)", 'buckle': "扣子", 'bug': "虫子", 'build': "建造", 'building': "大楼", 'built': "建造(过去)",
  'bumping': "碰撞中", 'burnt': "烧焦的", 'burp': "打嗝", 'bus': "公交车", 'but': "但是", 'buy': "买",
  'buzz': "巴斯", 'buzzness': "嗡嗡忙乱", 'buzzz': "嗡(嗡嗡声)", 'buzzzzzz': "嗡(嗡嗡声)", 'buzzzzzzzz': "嗡(嗡嗡声)", 'by': "被；由",
  'cake': "蛋糕", 'call': "叫；打电话", 'called': "叫(过去)", 'came': "来(过去)", 'can': "能", 'cannot': "不能",
  'cant': "不能(can't)", 'cape': "披风", 'car': "汽车", 'care': "关心", 'carried': "搬了", 'carry': "搬",
  'castle': "城堡", 'cat': "猫", 'catch': "抓住", 'caught': "抓(过去)", 'cave': "洞穴", 'caveman': "穴居人",
  'chase': "追逐", 'chased': "追了", 'chasing': "追逐中", 'cheer': "欢呼", 'cheered': "欢呼(过去)", 'chicken': "鸡肉",
  'child': "孩子", 'children': "孩子们", 'chocolate': "巧克力", 'choose': "选择", 'chose': "选择(过去)", 'christmas': "圣诞节",
  'circus': "马戏团", 'city': "城市", 'class': "班级", 'clean': "干净的", 'close': "关上", 'closed': "关着的",
  'cloud': "云", 'coach': "教练", 'cold': "冷的", 'come': "来", 'completely': "完全地", 'control': "控制",
  'cook': "做饭", 'cool': "酷的", 'cooled': "变凉了", 'cost': "花费", 'costumes': "服装(复数)", 'could': "能；过去能",
  'course': "当然", 'cow': "牛", 'crash': "撞", 'crashed': "撞了", 'cried': "哭(过去)", 'crown': "王冠",
  'cry': "哭", 'cut': "切", 'cute': "可爱的", 'dad': "爸爸", 'dance': "跳舞", 'danced': "跳舞(过去)",
  'danger': "危险", 'dark': "黑暗", 'day': "白天", 'dear': "亲爱的", 'deep': "深的", 'desk': "书桌",
  'did': "做(过去)", 'didnt': "没做(didn't)", 'difficult': "困难的", 'digital': "数字的", 'dinner': "晚餐", 'dinnertime': "晚餐时间",
  'dinosaur': "恐龙", 'dirty': "脏的", 'disappear': "消失", 'dish': "盘子", 'display': "展示", 'dive': "俯冲",
  'dived': "俯冲(过去)", 'dizzy': "头晕的", 'do': "做", 'does': "做(三单)", 'dog': "狗", 'dont': "不要(don't)",
  'door': "门", 'doozie': "厉害的家伙", 'down': "向下", 'downstairs': "楼下", 'dragon': "龙", 'drank': "喝(过去)",
  'draw': "画", 'dream': "梦", 'drew': "画(过去)", 'drink': "喝", 'drive': "驾驶", 'driver': "司机",
  'drivers': "司机(复数)", 'dropped': "掉了", 'drove': "驾驶(过去)", 'dude': "家伙", 'dump': "倾倒", 'dumped': "倒了",
  'dwarf': "矮人", 'each': "每个", 'eat': "吃", 'eazzy': "容易的(easy)", 'egg': "蛋", 'either': "要么",
  'elephant': "大象", 'else': "其他", 'empty': "空的", 'end': "结束", 'enough': "足够", 'escape': "逃跑",
  'escaped': "逃跑(过去)", 'even': "甚至", 'ever': "曾经", 'every': "每个", 'everyone': "每个人", 'everyones': "每个人的",
  'everything': "每件事", 'everywhere': "到处", 'eye': "眼睛", 'face': "脸", 'factory': "工厂", 'fairy': "仙女",
  'fall': "掉", 'family': "家庭", 'famous': "有名的", 'fantastic': "极好的", 'far': "远的", 'fast': "快的",
  'favorite': "最喜欢的", 'favoriteshoo': "最喜欢的鞋", 'fed': "喂(过去)", 'feed': "喂", 'feel': "感觉", 'feet': "脚(复数)",
  'fell': "掉(过去)", 'felt': "感觉(过去)", 'field': "田野", 'fight': "打架", 'fin': "鳍", 'finally': "终于",
  'find': "找到", 'finger': "手指", 'fire': "解雇；开火", 'fired': "解雇(过去)", 'first': "第一", 'fish': "鱼",
  'fivezzz': "五(嗡)", 'flew': "飞(过去)", 'flies': "苍蝇(复数)", 'floor': "地板", 'fly': "飞", 'flying': "飞",
  'flyswatter': "苍蝇拍", 'flyswatters': "苍蝇拍(复数)", 'follow': "跟随", 'followed': "跟了", 'food': "食物", 'foot': "脚",
  'football': "足球", 'for': "为了；找", 'forever': "永远", 'forgave': "原谅(过去)", 'forget': "忘记", 'forgive': "原谅",
  'forgot': "忘记(过去)", 'fossil': "化石", 'fought': "打架(过去)", 'found': "找到(过去)", 'fountain': "喷泉", 'frankenfly': "弗兰蝇",
  'fred': "弗雷德(人名)", 'free': "自由的", 'freeze': "冻结", 'friend': "朋友", 'friendship': "友谊", 'frienz': "朋友们(friends)",
  'frog': "青蛙", 'from': "从", 'front': "前面", 'froze': "冻结(过去)", 'full': "饱的", 'fun': "有趣的",
  'funny': "有趣的", 'funzzie': "有趣的(funny)", 'futurethe': "未来那个", 'galaxy': "星系", 'game': "游戏", 'garbage': "垃圾",
  'garbageman': "垃圾工", 'garden': "花园", 'gasped': "倒吸一口气", 'gave': "给(过去)", 'gentleman': "绅士", 'gentlemans': "绅士们",
  'get': "得到", 'getting': "正在得到", 'giant': "巨大的", 'gift': "礼物", 'girl': "女孩", 'give': "给",
  'glass': "玻璃杯", 'gluk': "咕噜(声)", 'go': "走", 'goat': "山羊", 'going': "正在去", 'gone': "走了",
  'good': "好的", 'got': "得到(过去)", 'grab': "抓", 'grabbed': "抓(过去)", 'grandma': "奶奶", 'grandpa': "爷爷",
  'grape': "葡萄", 'great': "棒的", 'green': "绿色", 'grew': "长大(过去)", 'gross': "恶心的", 'grosser': "更恶心的",
  'ground': "地面", 'grow': "长大", 'growled': "咆哮", 'grozz': "恶心的(gross)", 'guards': "卫兵", 'guide': "向导",
  'guy': "家伙", 'had': "有(过去)", 'hair': "头发", 'hairy': "多毛的", 'hamburger': "汉堡", 'hamster': "仓鼠",
  'hand': "手", 'handsome': "英俊的", 'hang': "挂", 'happily': "开心地", 'happy': "高兴的", 'hard': "硬的",
  'has': "有", 'hat': "帽子", 'have': "有", 'he': "他", 'head': "头", 'hear': "听见",
  'heard': "听见(过去)", 'heavy': "重的", 'held': "握住(过去)", 'hello': "你好", 'helmet': "头盔", 'help': "帮助",
  'helped': "帮助(过去)", 'her': "她的", 'herder': "牧人", 'here': "这里", 'hero': "英雄", 'herozzz': "英雄(嗡)",
  'herozzzz': "英雄(嗡)", 'hes': "他是(he's)", 'hey': "嘿", 'hi': "你好", 'hid': "躲(过去)", 'hide': "躲藏",
  'hideandseek': "捉迷藏", 'high': "高的", 'himself': "他自己", 'his': "他的", 'hit': "打", 'hold': "握住",
  'hole': "洞", 'home': "家", 'homework': "家庭作业", 'hook': "钩子", 'hooray': "好耶", 'horse': "马",
  'hot': "热的", 'hotel': "旅馆", 'hotels': "旅馆们", 'hotelzz': "旅馆(嗡)", 'house': "房子", 'how': "怎么",
  'hug': "拥抱", 'hugged': "拥抱(过去)", 'hung': "挂(过去)", 'hungry': "饿的", 'hurt': "受伤", 'i': "我",
  'idea': "主意", 'if': "如果", 'ill': "生病的", 'im': "我是(I'm)", 'imagined': "想象", 'in': "在…里",
  'inside': "里面", 'instead': "反而", 'into': "进入", 'is': "是", 'island': "岛屿", 'iswatter': "是水(is water)",
  'it': "它", 'its': "它的", 'ive': "我已经(I've)", 'iz': "是(is)", 'jacks': "杰克们", 'jail': "监狱",
  'jar': "罐子", 'join': "加入", 'joined': "加入了", 'judge': "评委", 'judges': "评委", 'juice': "果汁",
  'jump': "跳", 'jumped': "跳(过去)", 'just': "刚才；仅仅", 'keep': "保持", 'kept': "保持(过去)", 'key': "钥匙",
  'kicked': "踢了", 'kid': "小孩", 'kids': "孩子们", 'king': "国王", 'kissed': "亲了", 'kissing': "正在亲",
  'kitchen': "厨房", 'knew': "知道(过去)", 'knocked': "敲了", 'know': "知道", 'knows': "知道(三单)", 'laboratory': "实验室",
  'lady': "女士", 'landed': "着陆", 'landing': "着陆", 'last': "最后的", 'late': "迟到的", 'laugh': "笑",
  'laughed': "笑(过去)", 'leading': "带领", 'learn': "学习", 'learned': "学习(过去)", 'leave': "离开", 'led': "带领了",
  'left': "离开(过去)", 'let': "让", 'light': "轻的", 'like': "喜欢", 'liked': "喜欢(过去)", 'line': "队伍",
  'lit': "点亮(过去)", 'little': "小的", 'lived': "住过", 'living': "生活", 'liz': "莉兹", 'lizzz': "莉兹(嗡)",
  'long': "长的", 'look': "看", 'looked': "看(过去)", 'looking': "看；寻找", 'loops': "圈圈", 'loozzz': "松的(loose嗡)",
  'lose': "丢失", 'lost': "丢失(过去)", 'lot': "许多", 'loud': "大声的", 'love': "爱", 'loved': "爱(过去)",
  'low': "低的", 'lumpy': "疙疙瘩瘩的", 'lunch': "午饭", 'lunchnot': "午饭不", 'lunchroom': "食堂", 'lunchtime': "午饭时间",
  'machines': "机器", 'mad': "生气的", 'made': "做(过去)", 'magic': "魔法", 'make': "做；制造", 'making': "正在做",
  'man': "男人", 'married': "结婚了", 'mascot': "吉祥物", 'mask': "面具", 'matching': "相配的", 'may': "也许",
  'maybe': "也许", 'me': "我", 'mean': "意思是", 'meanwhile': "与此同时", 'meet': "遇见", 'mess': "一团糟",
  'met': "遇见(过去)", 'mezzy': "脏乱的(messy)", 'might': "可能", 'milk': "牛奶", 'minute': "一会儿", 'miss': "错过",
  'missed': "错过(过去)", 'mom': "妈妈", 'monster': "怪物", 'mop': "拖把", 'more': "更；更多", 'morning': "早晨",
  'most': "最", 'motorboat': "汽艇", 'mouth': "嘴巴", 'museum': "博物馆", 'muzzle': "马兹尔(午餐阿姨)", 'muzzz': "嗡",
  'my': "我的", 'name': "名字", 'namebuzz': "名字(嗡)", 'named': "名叫", 'nasty': "讨厌的", 'neck': "脖子",
  'need': "需要", 'needed': "需要(过去)", 'needs': "需要(三单)", 'new': "新的", 'newzz': "新闻(news)", 'next': "下一个",
  'nice': "好的", 'night': "夜晚", 'ninja': "忍者", 'nizze': "不错的(nice)", 'no': "不；没有", 'nodded': "点头",
  'nose': "鼻子", 'not': "不", 'note': "便条", 'now': "现在", 'ocean': "海洋", 'of': "的",
  'off': "离开", 'oh': "哦", 'okay': "好的", 'old': "古老的", 'on': "在…上", 'once': "曾经",
  'one': "一", 'only': "只有", 'onto': "到...上", 'oops': "哎呀", 'oopz': "哎呀", 'oozy': "黏糊糊的",
  'open': "开着的", 'opened': "打开(过去)", 'or': "或者", 'other': "其他的", 'ouch': "哎哟", 'our': "我们的",
  'out': "出来", 'outside': "外面", 'over': "在…上方", 'overboard': "落水", 'own': "自己的", 'paid': "付(过去)",
  'paint': "颜料", 'painting': "画作", 'paper': "纸", 'parachutes': "降落伞", 'park': "公园", 'party': "派对",
  'pass': "经过", 'passing': "经过", 'past': "经过", 'pay': "付", 'peas': "豌豆", 'peeked': "偷看了",
  'perfect': "完美的", 'pests': "害虫", 'pet': "宠物", 'phonics': "自然拼读", 'picked': "摘了", 'picnic': "野餐",
  'pie': "派", 'piece': "一块", 'pig': "猪", 'pilot': "飞行员", 'pink': "粉色的", 'pirate': "海盗",
  'pirates': "海盗们", 'pizza': "披萨", 'place': "地方", 'plan': "计划", 'planet': "行星", 'planned': "计划了",
  'play': "玩", 'played': "玩(过去)", 'pocket': "口袋", 'pointed': "指向", 'pool': "泳池", 'porridge': "粥",
  'power': "力量", 'present': "礼物", 'pretended': "假装", 'pretty': "漂亮的", 'prince': "王子", 'princess': "公主",
  'project': "项目", 'proud': "骄傲的", 'puddle': "水坑", 'put': "放", 'puzzles': "拼图", 'quarterback': "四分卫",
  'quarterbacks': "四分卫们", 'queen': "女王", 'quick': "迅速的", 'quiet': "安静的", 'raced': "赛跑", 'rampaging': "横冲直撞",
  'ran': "跑(过去)", 'rang': "响(过去)", 'read': "读", 'ready': "准备好的", 'red': "红色的", 'release': "释放",
  'remembered': "记得", 'rescue': "救援", 'rescued': "救援(过去)", 'restaurant': "餐厅", 'ride': "乘坐", 'ridezzz': "骑(嗡)",
  'riding': "骑", 'right': "对的", 'ring': "响", 'rise': "升起", 'road': "路", 'roadkill': "路上死动物",
  'roar': "吼叫", 'roared': "吼叫(过去)", 'robot': "机器人", 'rocket': "火箭", 'rode': "乘坐(过去)", 'room': "房间",
  'rose': "升起(过去)", 'rotten': "腐烂的", 'round': "圆的", 'royal': "皇家的", 'roz': "罗兹(午餐阿姨)", 'rule': "统治",
  'run': "跑", 'running': "跑", 'sad': "伤心的", 'safe': "安全的", 'said': "说(过去)", 'saidglurk': "咕噜地说",
  'saidmizz': "Miz地说", 'saidmore': "更多地说", 'saidrozzz': "rozzz地说", 'same': "相同的", 'sang': "唱(过去)", 'sank': "沉(过去)",
  'sat': "坐(过去)", 'save': "拯救", 'saved': "拯救(过去)", 'saw': "看见(过去)", 'say': "说", 'scare': "吓",
  'scared': "害怕的", 'scary': "可怕的", 'school': "学校", 'score': "得分", 'scored': "得分", 'screamed': "尖叫",
  'second': "第二", 'secret': "秘密", 'see': "看见", 'seek': "寻找", 'sell': "卖", 'send': "送",
  'sent': "送(过去)", 'set': "放", 'shark': "鲨鱼", 'she': "她", 'shed': "棚屋", 'ship': "船",
  'shoo': "嘘走", 'short': "短的", 'shot': "射", 'shout': "喊", 'shouted': "喊(过去)", 'show': "表演；秀",
  'showed': "展示(过去)", 'shut': "关", 'side': "边", 'silly': "傻乎乎的", 'sing': "唱歌", 'sink': "沉",
  'sister': "姐妹", 'sit': "坐", 'size': "尺寸", 'skeleton': "骷髅", 'sky': "天空", 'sleep': "睡",
  'sleepy': "困的", 'slept': "睡(过去)", 'slime': "黏液", 'slimiest': "最黏的", 'slimy': "黏糊糊的", 'slow': "慢的",
  'small': "小的", 'smart': "聪明的", 'smartest': "最聪明的", 'smashed': "砸碎", 'smell': "闻", 'smelled': "闻了",
  'smelly': "臭的", 'smile': "微笑", 'smiled': "微笑(过去)", 'snapped': "猛咬", 'sneak': "潜行", 'sneaked': "潜行(过去)",
  'snow': "雪", 'so': "于是", 'soft': "软的", 'sold': "卖(过去)", 'some': "一些", 'something': "某物",
  'song': "歌", 'sorry': "抱歉", 'sought': "寻找(过去)", 'soup': "汤", 'sour': "酸的", 'space': "太空",
  'spaceship': "宇宙飞船", 'speak': "说", 'special': "特别的", 'spend': "花费", 'spent': "花费(过去)", 'spider': "蜘蛛",
  'spied': "发现(过去)", 'spilled': "洒了", 'spin': "旋转", 'spit': "吐", 'splashed': "溅起", 'splashing': "溅起",
  'spoke': "说(过去)", 'spooky': "诡异的", 'spoon': "勺子", 'spot': "斑点", 'spy': "发现", 'squawked': "嘎嘎叫",
  'stand': "站", 'star': "星星", 'started': "开始", 'stay': "留下", 'stayed': "留下了", 'stays': "留下",
  'steal': "偷", 'stepped': "踩", 'stick': "粘", 'sticky': "黏的", 'still': "仍然", 'stole': "偷(过去)",
  'stomp': "跺脚", 'stomped': "跺脚(过去)", 'stood': "站(过去)", 'stop': "停", 'stopped': "停(过去)", 'stormy': "暴风雨的",
  'straight': "直的", 'strange': "奇怪的", 'strong': "强壮的", 'stuck': "粘(过去)", 'stuff': "东西", 'suddenly': "突然",
  'sun': "太阳", 'super': "超级", 'superheroes': "超级英雄", 'superloudness': "超级大声", 'superstrength': "超级力量", 'supper': "晚餐",
  'sure': "当然", 'surprise': "惊讶", 'surprised': "惊讶的", 'surprizze': "惊喜(surprise)", 'survive': "幸存", 'swallow': "吞",
  'swam': "游泳(过去)", 'swatter': "苍蝇拍", 'swatting': "拍打", 'sweet': "可爱的", 'swim': "游泳", 'swing': "挥舞",
  'sword': "剑", 'swung': "挥舞(过去)", 'table': "桌子", 'tackle': "擒抱", 'tail': "尾巴", 'take': "拿",
  'tale': "故事", 'talk': "说话", 'talked': "说话(过去)", 'tall': "高的", 'tapped': "轻拍", 'tasty': "好吃的",
  'taught': "教(过去)", 'teach': "教", 'team': "团队", 'tear': "撕", 'teeth': "牙齿(复数)", 'tell': "告诉",
  'than': "比", 'thank': "谢谢", 'that': "那", 'the': "这/那", 'then': "然后", 'there': "那里",
  'these': "这些", 'they': "他们", 'thing': "东西", 'think': "想", 'this': "这", 'those': "那些",
  'thought': "想(过去)", 'three': "三", 'threw': "扔(过去)", 'throne': "王座", 'through': "穿过", 'throw': "扔",
  'time': "时间", 'tiny': "微小的", 'tipped': "倾斜", 'tired': "累的", 'title': "标题", 'to': "去；到",
  'toes': "脚趾", 'together': "一起", 'told': "告诉(过去)", 'tongue': "舌头", 'too': "太；也", 'took': "拿(过去)",
  'tooth': "牙齿", 'top': "顶部", 'tore': "撕(过去)", 'touchdown': "达阵", 'toupee': "假发", 'tour': "游览",
  'tours': "游览", 'town': "小镇", 'train': "火车", 'trash': "垃圾", 'tree': "圣诞树", 'trick': "戏法",
  'tried': "试了", 'trip': "绊倒", 'troll': "巨魔", 'truck': "卡车", 'trunk': "树干", 'tumbled': "翻滚",
  'turn': "转身", 'turned': "转了", 'turnip': "萝卜", 'two': "二", 'ugly': "丑的", 'under': "在…下面",
  'understand': "理解", 'understood': "理解(过去)", 'unlocked': "打开了", 'until': "直到", 'up': "向上", 'upon': "在…上",
  'upside': "颠倒", 'used': "用了", 'very': "非常", 'visit': "拜访", 'voice': "声音", 'waiter': "服务员",
  'wake': "醒", 'walk': "走", 'walked': "走(过去)", 'want': "想要", 'wanted': "想要(过去)", 'warm': "温暖的",
  'was': "是(过去)", 'wash': "洗", 'washed': "洗了", 'wasnt': "不是(wasn't)", 'water': "水", 'way': "路",
  'we': "我们", 'wear': "穿", 'well': "好", 'went': "去(过去)", 'were': "是(过去)", 'wet': "湿的",
  'whap': "啪(拍打)", 'what': "什么", 'wheel': "轮子", 'when': "什么时候", 'where': "哪里", 'while': "当…时候",
  'white': "白色的", 'who': "谁", 'why': "为什么", 'will': "将", 'win': "赢", 'wind': "风",
  'window': "窗户", 'wipers': "雨刷", 'with': "和；用", 'woke': "醒(过去)", 'won': "赢(过去)", 'wondered': "想知道",
  'wonderful': "棒极了", 'word': "词", 'wore': "穿(过去)", 'work': "工作", 'world': "世界", 'worried': "担心",
  'worry': "担心", 'worst': "最差的", 'would': "会", 'wow': "哇", 'write': "写", 'wrong': "错的",
  'wrote': "写(过去)", 'wuzzee': "是(was)", 'wuzzie': "是", 'wuzzle': "是", 'wuzzzup': "怎么了(what's up)", 'yay': "耶",
  'yeah': "yeah(对)", 'yell': "大叫", 'yelled': "大叫(过去)", 'yellow': "黄色的", 'yes': "是", 'yezz': "是的(yes)",
  'yezzz': "是的", 'yezzzz': "是的", 'yikes': "呀(惊呼)", 'yikezz': "呀", 'you': "你", 'young': "年轻的",
  'your': "你的", 'youre': "你是(you're)", 'yuck': "呸/讨厌", 'yuckzz': "呸(嫌弃)", 'yum': "好吃", 'zillion': "无数",
  'zoom': "飞驰", 'zoomed': "飞驰(过去)",

  // ===== Starlight 0 预备级课本原文补充词（教材 PDF 提取，按主题归类）=====
  // 课堂指令 / 教学用语
  'listen': "听", 'guess': "猜", 'lesson': "课", 'match': "配对", 'unit': "单元", 'missing': "不见了",
  'circle': "圈出", 'rules': "规则", 'sentence': "句子", 'many': "许多", 'act': "表演", 'count': "数",
  'complete': "补全", 'role': "角色", 'louder': "更大声", 'listener': "听的人", 'letters': "字母(复数)",
  'words': "单词(复数)", 'raise': "举起", 'letter': "字母", 'please': "请", 'sort': "分类", 'pattern': "规律",
  'trace': "描红", 'clap': "拍手", 'quiz': "小测验", 'finish': "完成", 'chant': "韵律小诗", 'which': "哪一个",
  'pose': "姿势", 'number': "数字", 'parts': "部分(复数)", 'comes': "来(三单)", 'english': "英语",
  'carefully': "认真地", 'correct': "正确的", 'contact': "接触", 'helping': "帮忙", 'hands': "手(复数)",
  'repeat': "跟读", 'quieter': "更小声", 'them': "他们", 'wait': "等一等", 'goodbye': "再见",
  'teacher': "老师", 'participate': "参与", 'actively': "积极地", 'question': "问题", 'tips': "小贴士",
  'names': "名字(复数)", 'sentences': "句子(复数)", 'classify': "归类", 'start': "开始", 'study': "学习",
  'spell': "拼读", 'case': "大小写", 'manner': "礼貌", 'manners': "礼貌", 'objects': "物品(复数)",
  'given': "给出的", 'month': "月", 'monthly': "每月的", 'allow': "允许", 'themselves': "他们自己",
  'their': "他们的", 'doing': "正在做", 'should': "应该", 'equals': "等于", 'equal': "等于",
  'lowercase': "小写", 'lower': "小写的", 'uppercase': "大写", 'upper': "大写的", 'whats': "是什么(what's)",
  'review': "复习", 'says': "说(三单)", 'point': "指", 'fill': "填", 'welcome': "欢迎", 'kind': "种类",
  'order': "顺序", 'using': "使用", 'completed': "完成的", 'believe': "相信", 'independently': "独立地",
  'questions': "问题(复数)", 'example': "例子", 'partner': "同伴", 'introduce': "介绍", 'compare': "比较",
  'differences': "不同点", 'theme': "主题", 'phrases': "短语", 'describe': "描述", 'practice': "练习",
  'memory': "记忆", 'quickly': "快快地", 'slowly': "慢慢地", 'altogether': "一共", 'addition': "加法",
  'opposite': "相反的", 'part': "部分", 'competition': "比赛", 'race': "赛跑", 'winner': "获胜者",
  'page': "页", 'matches': "配对", 'report': "报告", 'shows': "展示(三单)", 'showing': "展示中",
  'lines': "线条", 'drawing': "画画", 'daily': "每天的", 'routines': "日常安排", 'everyday': "每天",
  'times': "次数", 'today': "今天", 'faster': "更快", 'quicker': "更快的", 'loudly': "大声地",
  'really': "真的", 'true': "真的", 'done': "完成", 'lets': "让我们(let's)", 'us': "我们", 'don': "不(don't)",
  'beginning': "开头", 'reading': "阅读", 'move': "动", 'watch': "看", 'video': "视频", 'bend': "弯下",
  'touch': "摸", 'rub': "搓", 'blow': "吹", 'lift': "抬起", 'poke': "戳", 'gather': "聚在一起",
  'share': "分享", 'enjoy': "享受", 'learns': "学(三单)", 'helps': "帮助(三单)", 'rushes': "冲(三单)",
  'cleans': "打扫(三单)", 'puts': "放(三单)", 'smiles': "微笑(三单)", 'wish': "愿望", 'wishes': "愿望(复数)",
  'polite': "有礼貌的", 'happier': "更开心", 'broken': "坏了的", 'yourself': "你自己", 'fault': "过错",
  'thanks': "谢谢", 'sokay': "没关系(it's okay)", 'awful': "糟糕的", 'plus': "加", 'tick': "打勾",

  // 颜色 / 数字 / 身体
  'color': "颜色", 'colors': "颜色(复数)", 'orange': "橙色；橙子", 'purple': "紫色的", 'numbers': "数字(复数)",
  'four': "四", 'five': "五", 'six': "六", 'seven': "七", 'eight': "八", 'nine': "九", 'ten': "十",
  'counting': "数数", 'body': "身体", 'eyes': "眼睛(复数)", 'ears': "耳朵(复数)", 'legs': "腿(复数)",
  'leg': "腿", 'arm': "胳膊", 'arms': "胳膊(复数)", 'noses': "鼻子(复数)", 'lips': "嘴唇", 'ear': "耳朵",

  // 人物 / 家庭 / 场所
  'friends': "朋友们", 'boys': "男孩们", 'girls': "女孩们", 'evening': "傍晚", 'afternoon': "下午",
  'conversation': "对话", 'classroom': "教室", 'bedroom': "卧室", 'bathroom': "卫生间", 'rooms': "房间(复数)",
  'playground': "操场", 'hospital': "医院", 'supermarket': "超市", 'bakery': "面包店", 'barbershop': "理发店",
  'shop': "商店", 'shopping': "购物", 'station': "车站", 'street': "街道", 'farm': "农场", 'zoo': "动物园",
  'sea': "大海", 'sand': "沙子", 'soil': "泥土", 'grass': "草地", 'buildings': "楼房(复数)",
  'destination': "目的地", 'traffic': "交通", 'lights': "灯(复数)", 'signs': "标志(复数)", 'police': "警察",
  'papa': "爸爸", 'abby': "Abby(人名)", 'leo': "Leo(人名)", 'grace': "Grace(人名)", 'sam': "Sam(人名)",
  'nori': "Nori(人名)", 'johny': "Johny(人名)", 'chinese': "中文的", 'birthday': "生日",

  // 玩具 / 物品 / 学习用品
  'toy': "玩具", 'toys': "玩具(复数)", 'doll': "娃娃", 'dolls': "娃娃(复数)", 'balloon': "气球",
  'balloons': "气球(复数)", 'ribbons': "丝带(复数)", 'gifts': "礼物(复数)", 'candles': "蜡烛(复数)",
  'hats': "帽子(复数)", 'gloves': "手套", 'scarf': "围巾", 'clothes': "衣服", 'quilt': "被子",
  'pillow': "枕头", 'sofa': "沙发", 'clock': "钟", 'lamp': "台灯", 'stove': "炉子", 'cupboard': "碗柜",
  'bookshelf': "书架", 'books': "书(复数)", 'schoolbag': "书包", 'pencils': "铅笔(复数)", 'crayons': "蜡笔(复数)",
  'eraser': "橡皮", 'glue': "胶水", 'knife': "刀", 'pan': "平底锅", 'vase': "花瓶", 'tub': "浴盆",
  'towel': "毛巾", 'comb': "梳子", 'toothbrush': "牙刷", 'toothpaste': "牙膏", 'shower': "淋浴",
  'toilet': "马桶", 'mirror': "镜子", 'card': "卡片", 'picture': "图片", 'pictures': "图片(复数)",
  'puzzle': "拼图", 'jigsaw': "拼图", 'blocks': "积木", 'models': "模型", 'shell': "贝壳", 'shells': "贝壳(复数)",
  'leaf': "树叶", 'flower': "花", 'flowers': "花(复数)", 'skates': "轮滑鞋", 'shovel': "小铲子",
  'seesaw': "跷跷板", 'slide': "滑梯", 'umbrella': "雨伞", 'kiss': "亲亲", 'kisses': "亲亲(复数)",
  'hugs': "拥抱(复数)", 'snacks': "零食(复数)", 'snack': "零食", 'bag': "袋子", 'bomb': "炸弹",

  // 交通工具 / 乐器 / 运动
  'cars': "小汽车(复数)", 'taxi': "出租车", 'subway': "地铁", 'ambulance': "救护车", 'scooter': "滑板车",
  'vehicle': "交通工具", 'vehicles': "交通工具(复数)", 'ferris': "摩天(轮)", 'merry': "旋转(木马)",
  'bumper': "碰碰(车)", 'instrument': "乐器", 'instruments': "乐器(复数)", 'guitar': "吉他",
  'flute': "长笛", 'violin': "小提琴", 'piano': "钢琴", 'drumbeat': "鼓点", 'musical': "音乐的",
  'music': "音乐", 'band': "乐队", 'tennis': "网球", 'basketball': "篮球", 'basketballs': "篮球(复数)",
  'footballs': "足球(复数)", 'balls': "球(复数)", 'playing': "正在玩", 'paly': "玩(play)",

  // 动物
  'animal': "动物", 'animals': "动物(复数)", 'pets': "宠物(复数)", 'lion': "狮子", 'tiger': "老虎",
  'panda': "熊猫", 'monkey': "猴子", 'rabbit': "兔子", 'rabbits': "兔子(复数)", 'turtle': "乌龟",
  'zebra': "斑马", 'zebras': "斑马(复数)", 'giraffe': "长颈鹿", 'giraffes': "长颈鹿(复数)", 'deer': "鹿",
  'bear': "熊", 'bears': "熊(复数)", 'alligator': "鳄鱼", 'elephants': "大象(复数)", 'parrot': "鹦鹉",
  'duck': "鸭子", 'birds': "鸟(复数)", 'cats': "猫(复数)", 'frogs': "青蛙(复数)", 'cows': "奶牛(复数)",
  'bee': "蜜蜂", 'bees': "蜜蜂(复数)", 'bumblebee': "大黄蜂", 'ant': "蚂蚁", 'spiders': "蜘蛛(复数)",
  'butterfly': "蝴蝶", 'butterflies': "蝴蝶(复数)", 'caterpillar': "毛毛虫", 'caterpillars': "毛毛虫(复数)",
  'bugs': "小虫子(复数)", 'jellyfish': "水母", 'octopus': "章鱼", 'starfish': "海星", 'dolphin': "海豚",
  'seahorse': "海马", 'squid': "鱿鱼", 'squids': "鱿鱼(复数)", 'crab': "螃蟹", 'crabs': "螃蟹(复数)",
  'oyster': "生蚝", 'oysters': "生蚝(复数)", 'shrimp': "虾", 'shrimps': "虾(复数)", 'eggs': "蛋(复数)",
  'ostrich': "鸵鸟", 'snowman': "雪人", 'superman': "超人", 'spiderman': "蜘蛛侠", 'transformer': "变形金刚",

  // 食物 / 水果 / 蔬菜
  'fruit': "水果", 'fruits': "水果(复数)", 'vegetable': "蔬菜", 'vegetables': "蔬菜(复数)",
  'banana': "香蕉", 'bananas': "香蕉(复数)", 'grapes': "葡萄", 'cherry': "樱桃", 'cherries': "樱桃(复数)",
  'oranges': "橙子(复数)", 'apple': "苹果", 'peach': "桃子", 'watermelon': "西瓜", 'melon': "瓜",
  'strawberry': "草莓", 'strawberries': "草莓(复数)", 'pineapple': "菠萝", 'pineapples': "菠萝(复数)",
  'kiwifruit': "猕猴桃", 'lychee': "荔枝", 'lychees': "荔枝(复数)", 'tomato': "西红柿", 'potato': "土豆",
  'broccoli': "西兰花", 'cauliflower': "花椰菜", 'cauliflowers': "花椰菜(复数)", 'eggplant': "茄子",
  'eggplants': "茄子(复数)", 'pumpkin': "南瓜", 'pumpkins': "南瓜(复数)", 'onion': "洋葱",
  'onions': "洋葱(复数)", 'lettuce': "生菜", 'lettuces': "生菜(复数)", 'celery': "芹菜",
  'cucumber': "黄瓜", 'cucumbers': "黄瓜(复数)", 'carrot': "胡萝卜", 'carrots': "胡萝卜(复数)",
  'bean': "豆子", 'beans': "豆子(复数)", 'salad': "沙拉", 'seafood': "海鲜", 'meat': "肉",
  'beef': "牛肉", 'pork': "猪肉", 'rice': "米饭", 'bread': "面包", 'cereal': "麦片", 'noodles': "面条",
  'buns': "包子", 'steamed': "蒸的", 'dumplings': "饺子", 'donut': "甜甜圈", 'donuts': "甜甜圈(复数)",
  'cookie': "曲奇饼", 'cookies': "曲奇饼(复数)", 'candies': "糖果(复数)", 'lollipop': "棒棒糖",
  'lollipops': "棒棒糖(复数)", 'marshmallow': "棉花糖", 'marshmallows': "棉花糖(复数)", 'gummy': "软糖",
  'jelly': "果冻", 'nuts': "坚果", 'raisins': "葡萄干", 'chips': "薯片", 'popcorn': "爆米花",
  'dough': "面团", 'yogurt': "酸奶", 'soda': "汽水", 'drinks': "饮料(复数)", 'ice': "冰",
  'cream': "奶油", 'scoops': "勺(球)", 'yummy': "好吃", 'fizzy': "冒泡的", 'bubbles': "泡泡",
  'mix': "混合", 'rainbow': "彩虹", 'plant': "植物", 'mushrooms': "蘑菇(复数)", 'curvy': "弯弯的",
  'things': "东西(复数)", 'circles': "圆圈(复数)", 'fat': "胖的", 'thin': "瘦的", 'ha': "哈",
  'la': "啦", 'tra': "啦(歌词)", 'di': "滴", 'da': "哒", 'moo': "哞", 'oink': "哼(猪叫)",
  'quack': "嘎嘎(鸭叫)", 'cluck': "咯咯(鸡叫)", 'whispering': "小声说", 'abracadabra': "阿布拉卡达布拉(咒语)",
  'hickety': "希克提(童谣)", 'pickety': "皮克提(童谣)", 'years': "岁；年", 'coming': "来了",
  'abc': "字母表", 'tv': "电视", 'www': "网址",
  'vs': "对阵", 'fix': "修好",
  'list': "清单", 'patterns': "规律(复数)", 'actions': "动作(复数)", 'add': "加", 'lay': "放置",

  // ---------- 阅读短文补词（2026-11-12） ----------
  // 起因：家长反馈「阅读时点单词经常提示查不到」。系统性扫了 96 篇预备级 +
  // 96 篇第一册短文，按 `wordBase` 归一后统计查不到的词形：
  //   预备级 8629 词次里缺 455（5.3%），第一册 7814 词次里缺 1112（14.2%），
  //   两册合并共 287 个不同词形。补完后两册都是 0.00%。
  //
  // 这批词的来源分三类，写的时候要保留各自的判据：
  //   ① 教材角色/人名地名（Monty / Lola / Mia / Tokyo…）—— 词典里本就没有，
  //      但孩子一定会点它们，所以给「人名」标注，别硬编成实义词；
  //   ② 真正的常用词漏收（must / near / people / story / chair / river…）——
  //      这是词典的洞，必须补；
  //   ③ 词形变化（goes / cries / tries / uses / waves…）—— `lookupZh` 的
  //      -s/-ed/-ing 回退只看「去掉词尾后的词根」，对 goes→go、cries→cry
  //      这类不规则变化无效，故按原形单列。
  //
  // ⚠️ 覆盖率由 src/utils/bookDict.test.ts 钉死：改短文或加课时若引入
  //    词典没有的词，那条测试会立刻红。别只靠肉眼翻短文。
  // 核心漏词
  'must': "必须", 'near': "在…附近", 'people': "人们", 'story': "故事",
  'use': "使用", 'uses': "使用(三单)", 'different': "不同的", 'alone': "独自",
  'board': "木板；黑板", 'much': "很多", 'fit': "合身", 'goal': "进球；目标",
  'grade': "年级", 'gray': "灰色的", 'him': "他(宾格)", 'mum': "妈妈",
  'bunny': "小兔子", 'bump': "撞",
  // 词形变化
  'goes': "去(三单)", 'cries': "哭(三单)", 'tries': "试(三单)", 'try': "试",
  'carries': "搬(三单)", 'picks': "摘下(三单)", 'pick': "摘；挑", 'kicks': "踢(三单)",
  'kick': "踢", 'pushes': "推(三单)", 'push': "推", 'climbs': "爬(三单)",
  'climb': "爬", 'hops': "单脚跳(三单)", 'hop': "单脚跳", 'waves': "挥手(三单)",
  'wave': "挥手；波浪", 'whispers': "小声说(三单)", 'whisper': "小声说", 'lives': "住在(三单)",
  'live': "居住",
  // 名词
  'wolf': "狼", 'woman': "女人",
  'chair': "椅子", 'chairs': "椅子(复数)", 'cup': "杯子", 'plate': "盘子",
  'plates': "盘子(复数)", 'pen': "笔", 'pens': "笔(复数)", 'pencil': "铅笔",
  'sock': "袜子", 'socks': "袜子(复数)", 'shoe': "鞋", 'shoes': "鞋(复数)",
  'pack': "打包", 'seeds': "种子(复数)", 'seed': "种子", 'candle': "蜡烛",
  'candy': "糖果", 'coat': "外套", 'crayon': "蜡笔", 'dress': "连衣裙",
  'drum': "鼓", 'hill': "小山", 'jacket': "夹克", 'kite': "风筝",
  'lamb': "小羊", 'lemon': "柠檬", 'lemons': "柠檬(复数)", 'lemonade': "柠檬水",
  'lime': "青柠", 'limes': "青柠(复数)", 'mango': "芒果", 'mangoes': "芒果(复数)",
  'mouse': "老鼠", 'moon': "月亮", 'nut': "坚果", 'pear': "梨",
  'plane': "飞机", 'ribbon': "丝带", 'river': "河", 'rock': "岩石",
  'skirt': "裙子", 'soap': "肥皂", 'soccer': "足球", 'square': "正方形",
  'squares': "正方形(复数)", 'suitcase': "行李箱", 'sunlight': "阳光", 'swan': "天鹅",
  'sweater': "毛衣", 'treasure': "宝藏", 'vacation': "假期", 'wall': "墙",
  'yard': "院子", 'airport': "机场", 'desert': "沙漠", 'jungle': "丛林",
  'shore': "岸边", 'stadium': "体育场", 'weather': "天气", 'rain': "雨；下雨",
  'shampoo': "洗发水", 'whistle': "口哨", 'wand': "魔杖", 'puppet': "木偶",
  'pyramid': "金字塔", 'mummy': "木乃伊", 'horn': "角；喇叭", 'bandage': "绷带",
  'bandages': "绷带(复数)", 'handprint': "手印", 'handprints': "手印(复数)", 'cheeks': "脸颊(复数)",
  'chest': "胸口", 'message': "消息", 'history': "历史", 'climate': "气候",
  'climates': "气候(复数)", 'coconut': "椰子", 'coconuts': "椰子(复数)", 'blossoms': "花(复数)",
  'daisy': "雏菊", 'figs': "无花果(复数)", 'gingerbread': "姜饼", 'smoothie': "奶昔",
  'chopsticks': "筷子", 'sherwani': "舍瓦尼(印度礼服)", 'sari': "纱丽", 'uniform': "制服",
  'pants': "裤子", 'shirt': "衬衫", 'tshirt': "T恤", 'baseball': "棒球",
  'hockey': "冰球", 'sport': "运动", 'sports': "运动(复数)", 'hoop': "篮筐",
  'puck': "冰球(球)", 'prize': "奖品", 'drums': "鼓(复数)", 'clarinet': "单簧管",
  'oboe': "双簧管",
  // 形容词副词
  'rainy': "下雨的", 'windy': "有风的", 'sunny': "晴朗的", 'thirsty': "口渴的",
  'dry': "干的", 'poor': "可怜的", 'similar': "相似的", 'identical': "一模一样的",
  'symmetrical': "对称的", 'symmetry': "对称", 'normal': "正常的", 'blond': "金发的",
  'golden': "金色的",
  // 动词
  'measure': "测量", 'imagine': "想象", 'skate': "滑冰", 'skip': "跳绳；跳过",
  'shoot': "射门", 'toward': "朝向", 'splash': "溅水", 'splish': "哗啦",
  // 其他
  'tomorrow': "明天", 'tonight': "今晚", 'sound': "声音", 'noise': "噪音",
  'distance': "距离", 'distances': "距离(复数)", 'meters': "米(复数)", 'centimeters': "厘米(复数)",
  'eighty': "八十", 'thirteen': "十三", 'twenty': "二十", 'rectangle': "长方形",
  'rectangles': "长方形(复数)", 'triangle': "三角形", 'triangles': "三角形(复数)", 'shapes': "形状(复数)",
  'shape': "形状", 'states': "州(复数)；国家", 'adult': "成年人", 'agent': "特工",
  'anyone': "任何人", 'artist': "艺术家", 'artists': "艺术家(复数)", 'athlete': "运动员",
  'aunt': "阿姨", 'twins': "双胞胎", 'uncle': "叔叔", 'cousin': "表亲",
  'cousins': "表亲(复数)", 'doctor': "医生", 'clown': "小丑", 'magician': "魔术师",
  'mermaid': "美人鱼", 'referee': "裁判", 'players': "球员(复数)", 'penguins': "企鹅(复数)",
  'seals': "海豹(复数)", 'seagulls': "海鸥(复数)", 'snails': "蜗牛(复数)", 'sheep': "绵羊",
  'foal': "小马驹", 'calf': "小牛", 'chick': "小鸡", 'lemur': "狐猴",
  'fossa': "马岛獴", 'lizard': "蜥蜴", 'gnome': "地精", 'gnomes': "地精(复数)",
  'baobab': "猴面包树", 'festival': "节日", 'diwali': "排灯节", 'trex': "霸王龙",
  'triceratops': "三角龙", 'sphinx': "狮身人面像", 'whose': "谁的", 'mr': "先生(Mr.)",
  'photos': "照片(复数)", 'doesnt': "不(doesn't)", 'isnt': "不是(isn't)", 'theyre': "他们是(they're)",
  'ok': "好的", 'bye': "再见", 'hurray': "好耶", 'phew': "呼(松口气)",
  'brr': "好冷", 'aww': "啊(感叹)", 'tweet': "啾啾(鸟叫)", 'bam': "砰",
  'bang': "砰", 'th': "第(th)", 'o': "哦", 'u': "你(U)",
  'er': "呃", 's': "的(所有格)", 'ch': "嗤(拟声)", 'mo': "哞(牛叫)",
  'pe': "呸(拟声)", 'ra': "啦(拟声)", 'merrygoround': "旋转木马", 'africa': "非洲",
  'america': "美国", 'india': "印度", 'indian': "印度的", 'japan': "日本",
  'egypt': "埃及", 'egyptian': "埃及的", 'french': "法国的", 'usa': "美国",
  'tokyo': "东京", 'sydney': "悉尼", 'york': "约克(纽约)", 'madagascar': "马达加斯加",
  'nile': "尼罗河", 'arctic': "北极的", 'polar': "极地的",
  // 人名
  'sammy': "萨米(人名)", 'pete': "皮特(人名)", 'paul': "保罗(人名)", 'nick': "尼克(人名)",
  'dan': "丹(人名)", 'alex': "亚历克斯(人名)", 'alice': "爱丽丝(人名)", 'anna': "安娜(人名)",
  'ann': "安(人名)", 'ben': "本(人名)", 'billy': "比利(人名)", 'charlie': "查理(人名)",
  'emma': "艾玛(人名)", 'jack': "杰克(人名)", 'jane': "简(人名)", 'jenny': "珍妮(人名)",
  'kate': "凯特(人名)", 'lily': "莉莉(人名)", 'lou': "卢(人名)", 'lucy': "露西(人名)",
  'mia': "米娅(人名)", 'mickey': "米奇(人名)", 'miho': "美穗(人名)", 'pia': "皮娅(人名)",
  'ruby': "露比(人名)", 'sato': "佐藤(人名)", 'tom': "汤姆(人名)", 'monty': "蒙蒂(人名)",
  'lola': "罗拉(人名)", 'pippa': "皮帕(人名)", 'bull': "公牛", 'sonic': "声波的",

}

/** 只补缺失键，绝不覆盖既有释义（多套绘本词典合并的单一口径）。 */
function mergeMissing(target: Record<string, string>, source: Record<string, string>): void {
  for (const [en, zh] of Object.entries(source)) {
    if (target[en] === undefined) target[en] = zh
  }
}

// 青蛙与蟾蜍（Frog and Toad）绘本词汇（252 词：toad/button/woods/porch…）。
// ⚠️ 只补 BOOK_WORD_ZH 里**缺失**的键，绝不覆盖既有释义（最安全）。
// 已验证与 Starlight 课本原文（bookQuiz 出题来源）几乎零重叠（仅 sick/mother），
// 不影响出题分布；详见 src/data/frogDict.ts 头部说明。
mergeMissing(BOOK_WORD_ZH, FROG_DICT)

// Winnie the Witch 绘本词汇（20 词：winnie/wilbur/witch/rosebush…）。
// 同样只补缺失键；已验证与 Starlight 课本原文零重叠，不影响出题。
mergeMissing(BOOK_WORD_ZH, WINNIE_DICT)

// 查词：先精确匹配，再尝试去掉常见词尾(-s/-es/-ed/-ing/-ly/-er/-est)回退到词根。
export function lookupZh(base: string): string | undefined {
  if (!base) return undefined
  if (BOOK_WORD_ZH[base]) return BOOK_WORD_ZH[base]
  for (const suf of ['est', 'ing', 'ed', 'es', 'ly', 'er', 's']) {
    if (base.endsWith(suf) && base.length - suf.length >= 3) {
      const stem = base.slice(0, -suf.length)
      if (BOOK_WORD_ZH[stem]) return BOOK_WORD_ZH[stem]
    }
  }
  return undefined
}

// 词形归一：小写、去掉所有非字母字符，作为查词典的 key。
export function wordBase(token: string): string {
  return token.toLowerCase().replace(/[^a-z]/g, '')
}

// 去掉首尾标点，避免 TTS 把 "." "“" 也读出来。
// 含中文弯引号(’‘)与英文弯引号(’‘)——教材原文常带这类字符,不清理会被读成怪音。
export function cleanForSpeak(tok: string): string {
  return tok.replace(/^[“”‘’"'`([{]+/, '').replace(/[.,!?;:”’“‘"'`)\]}]+$/, '').trim() || tok
}
