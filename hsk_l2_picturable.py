# HSK L2 Picturable Vocab
# Format: [zh_simplified, zh_traditional, pinyin, en, emoji]
# Gabungan L1 vocab (sudah terbukti) + L2 new yang ada emoji jelas

# Import L1 untuk dipakai di soal L2 juga
from hsk_l1_picturable import VOCAB_PICTURABLE_L1

# Vocab L2 NEW yang picturable
VOCAB_PICTURABLE_L2_NEW = [
    # Transportasi & tempat
    ["地铁","地鐵","dìtiě","subway","🚇"],
    ["机场","機場","jīchǎng","airport","✈️"],
    ["车站","車站","chēzhàn","bus/train stop","🚏"],
    ["饭馆","飯館","fànguǎn","restaurant","🍽️"],
    ["教室","教室","jiàoshì","classroom","🏫"],
    ["图书馆","圖書館","túshūguǎn","library","📚"],
    # Benda
    ["床","床","chuáng","bed","🛏️"],
    ["门","門","mén","door","🚪"],
    ["本子","本子","běnzi","notebook","📓"],
    ["笔","筆","bǐ","pen","✏️"],
    ["包","包","bāo","bag","👜"],
    ["帽子","帽子","màozi","hat","🎩"],
    ["票","票","piào","ticket","🎟️"],
    # Warna
    ["白色","白色","báisè","white","⬜"],
    ["黑色","黑色","hēisè","black","⬛"],
    ["红色","紅色","hóngsè","red","🔴"],
    ["蓝色","藍色","lánsè","blue","🔵"],
    # Aktivitas & olahraga
    ["游泳","游泳","yóuyǒng","swimming","🏊"],
    ["跑","跑","pǎo","run","🏃"],
    ["爬山","爬山","páshān","climb mountain","⛰️"],
    ["踢足球","踢足球","tī zúqiú","play football","⚽"],
    ["打篮球","打籃球","dǎ lánqiú","play basketball","🏀"],
    ["画","畫","huà","draw/paint","🎨"],
    ["唱歌","唱歌","chànggē","sing","🎤"],
    ["跳舞","跳舞","tiàowǔ","dance","💃"],
    # Orang & hubungan
    ["同事","同事","tóngshì","colleague","👔"],
    ["邻居","鄰居","línjū","neighbor","🏘️"],
    # Makanan & minuman baru
    ["鱼","魚","yú","fish","🐟"],
    ["红茶","紅茶","hóngchá","black tea","🍵"],
    # Alam
    ["树","樹","shù","tree","🌳"],
    ["花","花","huā","flower","🌸"],
    # Bangunan
    ["楼","樓","lóu","building/floor","🏢"],
    # Kesehatan
    ["身体","身體","shēntǐ","body/health","💪"],
    ["头","頭","tóu","head","👤"],
    ["手","手","shǒu","hand","✋"],
    ["脚","腳","jiǎo","foot","🦶"],
    ["眼睛","眼睛","yǎnjīng","eyes","👀"],
    # Waktu & kegiatan
    ["生日","生日","shēngrì","birthday","🎂"],
    ["礼物","禮物","lǐwù","gift","🎁"],
    ["旅游","旅遊","lǚyóu","travel","✈️"],
]

# Vocab L2 untuk soal teks (P3, P4, R2, R3, R4) - kata abstrak tapi penting
VOCAB_L2_TEXT = [
    ["因为","因為","yīnwèi","because",""],
    ["所以","所以","suǒyǐ","therefore",""],
    ["但是","但是","dànshì","but",""],
    ["虽然","雖然","suīrán","although",""],
    ["如果","如果","rúguǒ","if",""],
    ["已经","已經","yǐjīng","already",""],
    ["还是","還是","háishi","or/still",""],
    ["就","就","jiù","then/just",""],
    ["开始","開始","kāishǐ","start",""],
    ["结束","結束","jiéshù","end/finish",""],
    ["告诉","告訴","gàosu","tell",""],
    ["记得","記得","jìde","remember",""],
    ["觉得","覺得","juéde","feel/think",""],
    ["认为","認為","rènwéi","think/believe",""],
    ["知道","知道","zhīdào","know",""],
    ["简单","簡單","jiǎndān","simple",""],
    ["容易","容易","róngyì","easy",""],
    ["重要","重要","zhòngyào","important",""],
    ["努力","努力","nǔlì","hardworking",""],
    ["满意","滿意","mǎnyì","satisfied",""],
    ["比","比","bǐ","compare/than",""],
    ["从","從","cóng","from",""],
    ["然后","然後","ránhòu","then/after",""],
    ["一起","一起","yīqǐ","together",""],
    ["一定","一定","yīdìng","certainly",""],
    ["可能","可能","kěnéng","maybe",""],
    ["应该","應該","yīnggāi","should",""],
    ["必须","必須","bìxū","must",""],
]

# Vocab untuk Writing P2 (fill blank dari pinyin hint)
# Format: [zh, traditional, pinyin, en, emoji, example_sentence, blank_position]
VOCAB_WRITING_P2 = [
    ["茶","茶","chá","tea","🍵","你想喝___还是喝咖啡？","___"],
    ["水","水","shuǐ","water","💧","请给我一杯___。","___"],
    ["书","書","shū","book","📖","桌子上有一本___。","___"],
    ["猫","貓","māo","cat","🐱","我家有一只___。","___"],
    ["狗","狗","gǒu","dog","🐶","他很喜欢___。","___"],
    ["苹果","蘋果","píngguǒ","apple","🍎","我买了一些___。","___"],
    ["饭","飯","fàn","rice","🍚","妈妈在做___。","___"],
    ["学校","學校","xuéxiào","school","🏫","我每天去___上课。","___"],
    ["医院","醫院","yīyuàn","hospital","🏥","爸爸在___工作。","___"],
    ["电脑","電腦","diànnǎo","computer","💻","我用___学习。","___"],
    ["手机","手機","shǒujī","phone","📱","她在用___打电话。","___"],
    ["老师","老師","lǎoshī","teacher","👩‍🏫","我们的___很好。","___"],
    ["朋友","朋友","péngyou","friend","🤝","他是我的好___。","___"],
    ["妈妈","媽媽","māma","mother","👩","___做的饭很好吃。","___"],
    ["飞机","飛機","fēijī","airplane","✈️","我坐___去北京。","___"],
    ["火车","火車","huǒchē","train","🚂","他坐___来的。","___"],
    ["地铁","地鐵","dìtiě","subway","🚇","我每天坐___上班。","___"],
    ["超市","超市","chāoshì","supermarket","🛒","我去___买东西。","___"],
    ["电影","電影","diànyǐng","movie","🎬","他们去看___了。","___"],
    ["音乐","音樂","yīnyuè","music","🎵","她喜欢听___。","___"],
]

# Gabungan semua vocab picturable untuk L2
VOCAB_PICTURABLE_L2_ALL = VOCAB_PICTURABLE_L1 + VOCAB_PICTURABLE_L2_NEW

# Lokasi untuk P4 L2
VOCAB_L2_LOCATIONS = [
    ["家","家","jiā","home","🏠"],
    ["学校","學校","xuéxiào","school","🏫"],
    ["医院","醫院","yīyuàn","hospital","🏥"],
    ["超市","超市","chāoshì","supermarket","🛒"],
    ["商店","商店","shāngdiàn","shop","🏪"],
    ["饭馆","飯館","fànguǎn","restaurant","🍽️"],
    ["图书馆","圖書館","túshūguǎn","library","📚"],
    ["机场","機場","jīchǎng","airport","✈️"],
    ["地铁站","地鐵站","dìtiězhàn","subway station","🚇"],
    ["公园","公園","gōngyuán","park","🌳"],
    ["教室","教室","jiàoshì","classroom","🏫"],
    ["车站","車站","chēzhàn","bus stop","🚏"],
]

if __name__ == "__main__":
    print(f"L2 new picturable: {len(VOCAB_PICTURABLE_L2_NEW)}")
    print(f"L2 text vocab: {len(VOCAB_L2_TEXT)}")
    print(f"L2 writing P2: {len(VOCAB_WRITING_P2)}")
    print(f"L2 all picturable: {len(VOCAB_PICTURABLE_L2_ALL)}")
