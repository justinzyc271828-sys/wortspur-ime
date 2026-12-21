// Entry columns use spaces for alternatives and underscores for phrases.
// Nouns: lemma | gender | plural | Chinese | pinyin | English.
// A dash omits less useful plural senses in this beginner inventory.
(() => {
const nouns = `
Zug|m|Züge|火车 列车|huoche lieche|train trains
Bahnhof|m|Bahnhöfe|火车站 车站|huochezhan chezhan|station train_station
Bahn|f|Bahnen|铁路 轨道|tielu guidao|rail railway
U-Bahn|f|U-Bahnen|地铁|ditie|subway metro
Bus|m|Busse|公交车 公交 巴士|gongjiaoche gongjiao bashi|bus
Straßenbahn|f|Straßenbahnen|有轨电车 电车|youguidianche dianche|tram
Haltestelle|f|Haltestellen|公交站 站点|gongjiaozhan zhandian|stop bus_stop
Gleis|n|Gleise|站台 股道|zhantai gudao|track platform
Fahrkarte|f|Fahrkarten|车票 火车票|chepiao huochepiao|ticket train_ticket tickets
Flughafen|m|Flughäfen|机场|jichang|airport
Flugzeug|n|Flugzeuge|飞机|feiji|plane airplane
Fahrrad|n|Fahrräder|自行车 单车|zixingche danche|bike bicycle
Auto|n|Autos|汽车 车|qiche che|car cars
Straße|f|Straßen|街道 街 马路|jiedao jie malu|street road
Platz|m|Plätze|广场 座位 位置|guangchang zuowei weizhi|square seat place
Stadt|f|Städte|城市|chengshi|city town cities
Land|n|Länder|国家 乡村|guojia xiangcun|country
Reise|f|Reisen|旅行 旅程|lüxing lvxing luxing lvcheng|travel trip journey
Hotel|n|Hotels|酒店 旅馆|jiudian lvguan|hotel
Zimmer|n|Zimmer|房间|fangjian|room
Schlüssel|m|Schlüssel|钥匙|yaoshi|key
Koffer|m|Koffer|行李箱 箱子|xinglixiang xiangzi|suitcase
Tasche|f|Taschen|包 袋子|bao daizi|bag
Weg|m|Wege|路 道路|lu daolu|way path
Brücke|f|Brücken|桥|qiao|bridge
Park|m|Parks|公园|gongyuan|park
Baum|m|Bäume|树|shu|tree
Fluss|m|Flüsse|河 河流|he heliu|river
See|m|Seen|湖 湖泊|hu hupo|lake
Meer|n|Meere|海 大海|hai dahai|sea ocean
Berg|m|Berge|山|shan|mountain
Blume|f|Blumen|花|hua|flower
Himmel|m|-|天空|tiankong|sky
Sonne|f|Sonnen|太阳|taiyang|sun
Regen|m|-|雨|yu|rain
Schnee|m|-|雪|xue|snow
Wetter|n|-|天气|tianqi|weather
Kaffee|m|Kaffees|咖啡|kafei|coffee
Schwarztee|m|Schwarztees|红茶|hongcha|black_tea
Grüntee|m|Grüntees|绿茶|lvcha lücha|green_tea
Pfefferminztee|m|Pfefferminztees|薄荷茶|bohecha|peppermint_tea mint_tea
Hafermilch|f|-|燕麦奶|yanmainai|oat_milk
Espresso|m|Espressos|浓缩咖啡 意式浓缩|nongsuokafei yishinongsuo|espresso
Cappuccino|m|Cappuccinos|卡布奇诺|kabuqinuo|cappuccino
Apfelschorle|f|Apfelschorlen|苹果气泡水 苹果汁汽水|pingguoqipaoshui pingguozhiqishui|apple_spritzer
Brezel|f|Brezeln|碱水结 扭结面包|jianshuijie niujiemianbao|pretzel
Schnitzel|n|Schnitzel|炸肉排 煎肉排|zharoupai jianroupai|schnitzel cutlet
Café|n|Cafés|咖啡馆 咖啡店|kafeiguan kafeidian|cafe café
Tee|m|Tees|茶|cha|tea
Wasser|n|-|水|shui|water
Bier|n|Biere|啤酒|pijiu|beer
Milch|f|-|牛奶 奶|niunai nai|milk
Saft|m|Säfte|果汁|guozhi|juice
Brot|n|Brote|面包|mianbao|bread
Brötchen|n|Brötchen|小面包|xiaomianbao|roll bread_roll
Kuchen|m|Kuchen|蛋糕|dangao|cake
Apfel|m|Äpfel|苹果|pingguo|apple apples
Ei|n|Eier|鸡蛋 蛋|jidan dan|egg
Käse|m|-|奶酪 芝士|nailao zhishi|cheese
Reis|m|-|米饭 大米|mifan dami|rice
Nudel|f|Nudeln|面条|miantiao|noodle noodles
Gemüse|n|-|蔬菜|shucai|vegetables vegetable
Fleisch|n|-|肉|rou|meat
Fisch|m|Fische|鱼|yu|fish
Suppe|f|Suppen|汤|tang|soup
Frühstück|n|Frühstücke|早餐 早饭|zaocan zaofan|breakfast
Essen|n|Essen|食物 饭|shiwu fan|food meal
Restaurant|n|Restaurants|餐厅 饭店|canting fandian|restaurant
Speisekarte|f|Speisekarten|菜单|caidan|menu
Rechnung|f|Rechnungen|账单 发票|zhangdan fapiao|bill invoice
Glas|n|Gläser|玻璃杯|bolibei|glass
Tasse|f|Tassen|杯子 茶杯|beizi chabei|cup
Tisch|m|Tische|桌子|zhuozi|table desk
Stuhl|m|Stühle|椅子|yizi|chair
Bank|f|Banken|银行|yinhang|bank
Bank|f|Bänke|长椅|changyi|bench
Geld|n|-|钱|qian|money
Geschäft|n|Geschäfte|商店 生意|shangdian shengyi|shop business
Supermarkt|m|Supermärkte|超市|chaoshi|supermarket
Markt|m|Märkte|市场|shichang|market
Preis|m|Preise|价格 奖品|jiage jiangpin|price prize
Buch|n|Bücher|书 书本|shu shuben|book books
Buchhandlung|f|Buchhandlungen|书店|shudian|bookstore bookshop
Bibliothek|f|Bibliotheken|图书馆|tushuguan|library
Wort|n|Wörter|单词 词|danci ci|word words
Wörterbuch|n|Wörterbücher|词典 字典|cidian zidian|dictionary
Satz|m|Sätze|句子|juzi|sentence
Sprache|f|Sprachen|语言|yuyan|language
Frage|f|Fragen|问题 提问|wenti tiwen|question
Antwort|f|Antworten|回答 答案|huida daan|answer reply
Beispiel|n|Beispiele|例子 示例|lizi shili|example
Übung|f|Übungen|练习|lianxi|exercise practice
Schule|f|Schulen|学校|xuexiao|school
Universität|f|Universitäten|大学|daxue|university
Kurs|m|Kurse|课程 课|kecheng ke|course class
Lehrer|m|Lehrer|男老师 老师|nanlaoshi laoshi|teacher teachers
Lehrerin|f|Lehrerinnen|女老师 老师|nvlaoshi laoshi|teacher teachers
Schüler|m|Schüler|男学生 学生|nanxuesheng xuesheng|pupil student
Schülerin|f|Schülerinnen|女学生 学生|nvxuesheng xuesheng|pupil student
Arbeit|f|Arbeiten|工作|gongzuo|work job
Büro|n|Büros|办公室|bangongshi|office
Computer|m|Computer|电脑 计算机|diannao jisuanji|computer
Handy|n|Handys|手机|shouji|phone mobile
Nachricht|f|Nachrichten|消息 短信|xiaoxi duanxin|message news
Brief|m|Briefe|信 信件|xin xinjian|letter
Foto|n|Fotos|照片 相片|zhaopian xiangpian|photo photos
Bild|n|Bilder|图片 画|tupian hua|picture image
Film|m|Filme|电影|dianying|movie film
Video|n|Videos|视频|shipin|video
Musik|f|-|音乐|yinyue|music
Lied|n|Lieder|歌曲 歌|gequ ge|song
Idee|f|Ideen|想法 主意|xiangfa zhuyi|idea
Problem|n|Probleme|难题 问题|nanti wenti|problem
Fehler|m|Fehler|错误|cuowu|mistake error
Zeit|f|Zeiten|时间|shijian|time
Uhr|f|Uhren|钟 手表|zhong shoubiao|clock watch
Minute|f|Minuten|分钟|fenzhong|minute minutes
Stunde|f|Stunden|小时|xiaoshi|hour hours
Tag|m|Tage|一天 天 日|yitian tian ri|day days
Morgen|m|Morgen|早晨 早上|zaochen zaoshang|morning
Abend|m|Abende|晚上 傍晚|wanshang bangwan|evening
Nacht|f|Nächte|夜晚 夜|yewan ye|night
Woche|f|Wochen|星期 周|xingqi zhou|week
Wochenende|n|Wochenenden|周末|zhoumo|weekend
Monat|m|Monate|月 月份|yue yuefen|month
Jahr|n|Jahre|年|nian|year years
Termin|m|Termine|预约 约会|yuyue yuehui|appointment
Haus|n|Häuser|房子 家|fangzi jia|house home houses
Wohnung|f|Wohnungen|公寓 住房|gongyu zhufang|apartment flat
Küche|f|Küchen|厨房|chufang|kitchen
Tür|f|Türen|门|men|door
Fenster|n|Fenster|窗户|chuanghu|window
Bett|n|Betten|床|chuang|bed
Garten|m|Gärten|花园|huayuan|garden
Familie|f|Familien|家庭 家人|jiating jiaren|family
Mutter|f|Mütter|妈妈 母亲|mama muqin|mother mom
Vater|m|Väter|爸爸 父亲|baba fuqin|father dad
Bruder|m|Brüder|兄弟 哥哥 弟弟|xiongdi gege didi|brother
Schwester|f|Schwestern|姐妹 姐姐 妹妹|jiemei jiejie meimei|sister
Kind|n|Kinder|孩子 小孩|haizi xiaohai|child kid children kids
Mann|m|Männer|男人 丈夫|nanren zhangfu|man husband men
Frau|f|Frauen|女人 妻子|nvren qizi|woman wife women
Freund|m|Freunde|男性朋友 朋友 男朋友|nanxingpengyou pengyou nanpengyou|friend boyfriend friends
Freundin|f|Freundinnen|女性朋友 朋友 女朋友|nvxingpengyou pengyou nvpengyou|friend girlfriend friends
Mädchen|n|Mädchen|女孩|nvhai|girl
Hund|m|Hunde|狗 小狗|gou xiaogou|dog dogs
Katze|f|Katzen|猫 小猫|mao xiaomao|cat
Arzt|m|Ärzte|男医生 医生|nanyisheng yisheng|doctor doctors
Ärztin|f|Ärztinnen|女医生 医生|nvyisheng yisheng|doctor doctors
Krankenhaus|n|Krankenhäuser|医院|yiyuan|hospital
Apotheke|f|Apotheken|药房 药店|yaofang yaodian|pharmacy
Terminplan|m|Terminpläne|日程表|richengbiao|schedule
Kalender|m|Kalender|日历|rili|calendar
Anruf|m|Anrufe|电话 来电|dianhua laidian|call phone_call
Telefon|n|Telefone|电话机 电话|dianhuaji dianhua|telephone phone
Gespräch|n|Gespräche|谈话 对话 交谈|tanhua duihua jiaotan|conversation talk
E-Mail-Adresse|f|E-Mail-Adressen|邮箱地址 电子邮件地址 电子邮箱地址 邮箱|youxiangdizhi dianziyoujiandizhi dianziyouxiangdizhi youxiang|email_address e-mail_address
E-Mail|f|E-Mails|电子邮件 邮件|dianziyoujian youjian|email mail
Kontakt|m|Kontakte|联系人 联系|lianxiren lianxi|contact
Chat|m|Chats|聊天 聊天室|liaotian liaotianshi|chat
Anhang|m|Anhänge|附件|fujian|attachment
Datei|f|Dateien|文件|wenjian|file
Ordner|m|Ordner|文件夹|wenjianjia|folder
Link|m|Links|链接|lianjie|link
Webseite|f|Webseiten|网页 网站|wangye wangzhan|website webpage
Internet|n|-|互联网 网络|hulianwang wangluo|internet
WLAN|n|WLANs|无线网络 无线网|wuxianwangluo wuxianwang|wifi
Passwort|n|Passwörter|密码|mima|password
Bildschirm|m|Bildschirme|屏幕 显示器|pingmu xianshiqi|screen monitor
Tastatur|f|Tastaturen|键盘|jianpan|keyboard
Maus|f|Mäuse|鼠标|shubiao|mouse mice
Laptop|m|Laptops|笔记本电脑|bijibendiannao|laptop
Ladegerät|n|Ladegeräte|充电器|chongdianqi|charger
Akku|m|Akkus|电池|dianchi|battery
Kopfhörer|m|Kopfhörer|耳机|erji|headphones
Mikrofon|n|Mikrofone|麦克风 话筒|maikefeng huatong|microphone mic
Kamera|f|Kameras|相机|xiangji|camera
Aufnahme|f|Aufnahmen|录音 拍摄|luyin paishe|recording
Szene|f|Szenen|场景|changjing|scene
Schnitt|m|Schnitte|剪辑 剪切|jianji jianqie|cut editing
Ton|m|Töne|声音 音调|shengyin yindiao|sound tone
Stimme|f|Stimmen|嗓音 人声|sangyin rensheng|voice
Text|m|Texte|文本 文字|wenben wenzi|text
Zeile|f|Zeilen|行 一行|xing yihang|line
Titel|m|Titel|标题|biaoti|title
Untertitel|m|Untertitel|字幕|zimu|subtitle subtitles
Drehbuch|n|Drehbücher|剧本|juben|screenplay script
Programm|n|Programme|程序 节目|chengxu jiemu|program
App|f|Apps|应用 应用程序|yingyong yingyongchengxu|app
Software|f|-|软件|ruanjian|software
Code|m|Codes|代码|daima|code
Netzwerk|n|Netzwerke|网络|wangluo|network
Modell|n|Modelle|模型|moxing|model
Technik|f|Techniken|技术|jishu|technology technique
Maschine|f|Maschinen|机器|jiqi|machine
Forschung|f|-|研究 科研|yanjiu keyan|research
Mathematik|f|-|数学|shuxue|mathematics math
Zahl|f|Zahlen|数字 数|shuzi shu|number
Formel|f|Formeln|公式|gongshi|formula
Beweis|m|Beweise|证明|zhengming|proof
Teil|m|Teile|部分 零件|bufen lingjian|part
Lösung|f|Lösungen|解决办法 解答 方案|jiejuebanfa jieda fangan|solution
Grund|m|Gründe|原因 理由|yuanyin liyou|reason
Möglichkeit|f|Möglichkeiten|可能性 机会|kenengxing jihui|possibility
Entscheidung|f|Entscheidungen|决定|jueding|decision
Meinung|f|Meinungen|意见 看法|yijian kanfa|opinion
Gedanke|m|Gedanken|想法 念头|xiangfa niantou|thought
Plan|m|Pläne|计划|jihua|plan
Ziel|n|Ziele|目标 目的地|mubiao mudidi|goal destination
Anfang|m|Anfänge|开始 开头|kaishi kaitou|beginning start
Ende|n|Enden|结束 结尾|jieshu jiewei|end
Mitte|f|Mitten|中间|zhongjian|middle
Schritt|m|Schritte|步骤 一步|buzhou yibu|step
Änderung|f|Änderungen|变化 修改|bianhua xiugai|change
Erfahrung|f|Erfahrungen|经验 经历|jingyan jingli|experience
Erinnerung|f|Erinnerungen|回忆 提醒|huiyi tixing|memory reminder
Hoffnung|f|Hoffnungen|希望|xiwang|hope
Wunsch|m|Wünsche|愿望|yuanwang|wish
Traum|m|Träume|梦 梦想|meng mengxiang|dream
Gefühl|n|Gefühle|感觉 感情|ganjue ganqing|feeling
Angst|f|Ängste|害怕 恐惧|haipa kongju|fear
Freude|f|Freuden|喜悦 快乐|xiyue kuaile|joy
Glück|n|-|幸运 幸福|xingyun xingfu|luck happiness
Liebe|f|-|爱 爱情|ai aiqing|love
Ruhe|f|-|安静 平静 休息|anjing pingjing xiuxi|quiet peace
Spaß|m|-|乐趣 好玩|lequ haowan|fun
Interesse|n|Interessen|兴趣|xingqu|interest
Hobby|n|Hobbys|爱好|aihao|hobby
Sport|m|-|运动 体育|yundong tiyu|sport sports
Fußball|m|Fußbälle|足球|zuqiu|football soccer
Spiel|n|Spiele|游戏 比赛|youxi bisai|game
Konzert|n|Konzerte|音乐会 演唱会|yinyuehui yanchanghui|concert
Klavier|n|Klaviere|钢琴|gangqin|piano
Gitarre|f|Gitarren|吉他|jita|guitar
Instrument|n|Instrumente|乐器 工具|yueqi gongju|instrument
Tanz|m|Tänze|舞蹈|wudao|dance
Kunst|f|Künste|艺术|yishu|art
Museum|n|Museen|博物馆|bowuguan|museum
Kino|n|Kinos|电影院|dianyingyuan|cinema
Theater|n|Theater|剧院 剧场|juyuan juchang|theater theatre
Ausstellung|f|Ausstellungen|展览|zhanlan|exhibition
Geschichte|f|Geschichten|故事 历史|gushi lishi|story history
Roman|m|Romane|小说|xiaoshuo|novel
Gedicht|n|Gedichte|诗 诗歌|shi shige|poem
Zeitung|f|Zeitungen|报纸|baozhi|newspaper
Zeitschrift|f|Zeitschriften|杂志|zazhi|magazine
Artikel|m|Artikel|文章 冠词|wenzhang guanci|article
Kapitel|n|Kapitel|章节|zhangjie|chapter
Seite|f|Seiten|页面 页 边|yemian ye bian|page side
Thema|n|Themen|主题 话题|zhuti huati|topic subject
Inhalt|m|Inhalte|内容|neirong|content
Bericht|m|Berichte|报告|baogao|report
Nachrichtensendung|f|Nachrichtensendungen|新闻节目|xinwenjiemu|news_program news_broadcast
Übersetzung|f|Übersetzungen|翻译|fanyi|translation
Grammatik|f|Grammatiken|语法|yufa|grammar
Aussprache|f|-|发音|fayin|pronunciation
Rechtschreibung|f|-|拼写 正字法|pinxie zhengzifa|spelling
Bedeutung|f|Bedeutungen|意思 意义|yisi yiyi|meaning
Verb|n|Verben|动词|dongci|verb
Nomen|n|Nomen|名词|mingci|noun
Adjektiv|n|Adjektive|形容词|xingrongci|adjective
Präposition|f|Präpositionen|介词|jieci|preposition
Fall|m|Fälle|格 情况 案例|ge qingkuang anli|case
Buchstabe|m|Buchstaben|字母|zimu|letter_of_alphabet
Vokabel|f|Vokabeln|生词 词汇|shengci cihui|vocabulary_word
Lektion|f|Lektionen|一课 课文|yike kewen|lesson
Unterricht|m|-|课堂 教学 上课|ketang jiaoxue shangke|class teaching
Klasse|f|Klassen|班级 课堂|banji ketang|class
Prüfung|f|Prüfungen|考试|kaoshi|exam examination
Test|m|Tests|测试 测验|ceshi ceyan|test
Note|f|Noten|成绩 音符|chengji yinfu|grade note
Aufgabe|f|Aufgaben|任务 题目|renwu timu|task exercise
Hausaufgabe|f|Hausaufgaben|作业 家庭作业|zuoye jiatingzuoye|homework
Pause|f|Pausen|休息 课间 暂停|xiuxi kejian zanting|break pause
Studium|n|Studien|大学学业 学业|daxuexueye xueye|studies
Student|m|Studenten|男大学生 大学生|nandaxuesheng daxuesheng|student
Studentin|f|Studentinnen|女大学生 大学生|nvdaxuesheng daxuesheng|student
Professor|m|Professoren|男教授 教授|nanjiaoshou jiaoshou|professor
Professorin|f|Professorinnen|女教授 教授|nvjiaoshou jiaoshou|professor
Stift|m|Stifte|笔|bi|pen
Bleistift|m|Bleistifte|铅笔|qianbi|pencil
Heft|n|Hefte|练习本 本子|lianxiben benzi|notebook
Papier|n|Papiere|纸 文件|zhi wenjian|paper
Blatt|n|Blätter|纸张 叶子|zhizhang yezi|sheet leaf
Tafel|f|Tafeln|黑板|heiban|blackboard
Rucksack|m|Rucksäcke|背包 书包|beibao shubao|backpack
Brille|f|Brillen|眼镜|yanjing|glasses
Firma|f|Firmen|公司 企业|gongsi qiye|company
Unternehmen|n|Unternehmen|企业 公司|qiye gongsi|business enterprise
Projekt|n|Projekte|项目|xiangmu|project
Auftrag|m|Aufträge|订单 委托|dingdan weituo|order assignment
Job|m|Jobs|职位 工作|zhiwei gongzuo|job
Beruf|m|Berufe|职业|zhiye|profession occupation
Stelle|f|Stellen|岗位 职位|gangwei zhiwei|position vacancy
Chef|m|Chefs|男老板 老板|nanlaoban laoban|boss
Chefin|f|Chefinnen|女老板 老板|nvlaoban laoban|boss
Kollege|m|Kollegen|男同事 同事|nantongshi tongshi|colleague coworker
Kollegin|f|Kolleginnen|女同事 同事|nvtongshi tongshi|colleague coworker
Team|n|Teams|团队 小组|tuandui xiaozu|team
Kunde|m|Kunden|男客户 客户|nankehu kehu|customer client
Kundin|f|Kundinnen|女客户 客户|nvkehu kehu|customer client
Meeting|n|Meetings|会议 开会|huiyi kaihui|meeting
Besprechung|f|Besprechungen|工作会议 讨论 会议|gongzuohuiyi taolun huiyi|meeting discussion
Sitzung|f|Sitzungen|会议 会议期|huiyi huiyiqi|session
Präsentation|f|Präsentationen|演示 展示|yanshi zhanshi|presentation
Konferenz|f|Konferenzen|大会 会议|dahui huiyi|conference
Einladung|f|Einladungen|邀请|yaoqing|invitation
Bewerbung|f|Bewerbungen|申请 求职申请|shenqing qiuzhishenqing|application
Lebenslauf|m|Lebensläufe|简历|jianli|resume cv
Vertrag|m|Verträge|合同 合约|hetong heyue|contract
Gehalt|n|Gehälter|工资 薪水|gongzi xinshui|salary
Urlaub|m|Urlaube|假期 休假|jiaqi xiujia|vacation holiday
Feierabend|m|-|下班 下班时间|xiaban xiabanshijian|end_of_work
Feier|f|Feiern|庆祝 聚会|qingzhu juhui|celebration
Party|f|Partys|派对 聚会|paidui juhui|party
Geburtstag|m|Geburtstage|生日|shengri|birthday
Geschenk|n|Geschenke|礼物|liwu|gift present
Überraschung|f|Überraschungen|惊喜|jingxi|surprise
Feiertag|m|Feiertage|节日 假日|jieri jiari|holiday
Montag|m|Montage|星期一 周一|xingqiyi zhouyi|monday
Dienstag|m|Dienstage|星期二 周二|xingqier zhouer|tuesday
Mittwoch|m|Mittwoche|星期三 周三|xingqisan zhousan|wednesday
Donnerstag|m|Donnerstage|星期四 周四|xingqisi zhousi|thursday
Freitag|m|Freitage|星期五 周五|xingqiwu zhouwu|friday
Samstag|m|Samstage|星期六 周六|xingqiliu zhouliu|saturday
Sonntag|m|Sonntage|星期天 星期日 周日 周天|xingqitian xingqiri zhouri zhoutian|sunday
Frühling|m|Frühlinge|春天 春季|chuntian chunji|spring
Sommer|m|Sommer|夏天 夏季|xiatian xiaji|summer
Herbst|m|Herbste|秋天 秋季|qiutian qiuji|autumn fall
Winter|m|Winter|冬天 冬季|dongtian dongji|winter
Vormittag|m|Vormittage|上午|shangwu|forenoon
Mittag|m|Mittage|中午|zhongwu|noon
Nachmittag|m|Nachmittage|下午|xiawu|afternoon
Sekunde|f|Sekunden|秒 秒钟|miao miaozhong|second
Datum|n|Daten|日期|riqi|date
Uhrzeit|f|Uhrzeiten|时刻 钟点|shike zhongdian|time_of_day
Mal|n|Male|次 回|ci hui|time_instance
Treffen|n|Treffen|见面 会面|jianmian huimian|meetup meeting
Verabredung|f|Verabredungen|约会 约定|yuehui yueding|appointment date
Verspätung|f|Verspätungen|晚点 迟到 延误|wandian chidao yanwu|delay
Abfahrt|f|Abfahrten|发车 出发|fache chufa|departure
Ankunft|f|Ankünfte|到达 抵达|daoda dida|arrival
Anschluss|m|Anschlüsse|换乘 接驳|huancheng jiebo|connection
Verbindung|f|Verbindungen|联系 连接 车次|lianxi lianjie checi|connection
Ticket|n|Tickets|票 门票|piao menpiao|ticket tickets
Bahnsteig|m|Bahnsteige|月台 站台|yuetai zhantai|platform
Eingang|m|Eingänge|入口|rukou|entrance
Ausgang|m|Ausgänge|出口|chukou|exit
Aufzug|m|Aufzüge|电梯|dianti|elevator lift
Treppe|f|Treppen|楼梯|louti|stairs staircase
Rolltreppe|f|Rolltreppen|自动扶梯|zidongfuti|escalator
Ampel|f|Ampeln|红绿灯|honglvdeng|traffic_light
Kreuzung|f|Kreuzungen|十字路口 路口|shizilukou lukou|crossing intersection
Ecke|f|Ecken|拐角 角落|guaijiao jiaoluo|corner
Richtung|f|Richtungen|方向|fangxiang|direction
Adresse|f|Adressen|地址|dizhi|address
Karte|f|Karten|卡 地图 卡片|ka ditu kapian|card map
Stadtplan|m|Stadtpläne|城市地图|chengshiditu|city_map
Linie|f|Linien|线路 线|xianlu xian|line
Fahrt|f|Fahrten|行程 车程|xingcheng checheng|ride journey
Flug|m|Flüge|航班 飞行|hangban feixing|flight
Taxi|n|Taxis|出租车 的士|chuzuche dishi|taxi cab
Schiff|n|Schiffe|船|chuan|ship
Boot|n|Boote|小船|xiaochuan|boat
Motorrad|n|Motorräder|摩托车|motuoche|motorcycle
Verkehr|m|-|交通|jiaotong|traffic
Stau|m|Staus|堵车 拥堵|duche yongdu|traffic_jam
Parkplatz|m|Parkplätze|停车位 停车场|tingchewei tingchechang|parking
Fahrer|m|Fahrer|司机 驾驶员|siji jiashiyuan|driver
Fahrerin|f|Fahrerinnen|女司机|nvsiji|driver
Pass|m|Pässe|护照|huzhao|passport
Visum|n|Visa|签证|qianzheng|visa
Ausweis|m|Ausweise|证件 身份证|zhengjian shenfenzheng|id identification
Gepäck|n|-|行李|xingli|luggage baggage
Reiseversicherung|f|Reiseversicherungen|旅行保险|lvxingbaoxian|travel_insurance
Grenze|f|Grenzen|边界 边境|bianjie bianjing|border
Polizei|f|-|警察 警方|jingcha jingfang|police
Botschaft|f|Botschaften|大使馆 消息|dashiguan xiaoxi|embassy
Zentrum|n|Zentren|中心|zhongxin|center centre
Innenstadt|f|Innenstädte|市中心|shizhongxin|downtown
Dorf|n|Dörfer|村子 村庄|cunzi cunzhuang|village
Gegend|f|Gegenden|地区 附近|diqu fujin|area
Ort|m|Orte|地方 地点|difang didian|place location
Norden|m|-|北方 北部|beifang beibu|north
Süden|m|-|南方 南部|nanfang nanbu|south
Osten|m|-|东方 东部|dongfang dongbu|east
Westen|m|-|西方 西部|xifang xibu|west
Welt|f|Welten|世界|shijie|world
Natur|f|-|自然 大自然|ziran daziran|nature
Wald|m|Wälder|森林|senlin|forest
Strand|m|Strände|沙滩 海滩|shatan haitan|beach
Insel|f|Inseln|岛 岛屿|dao daoyu|island
Wiese|f|Wiesen|草地|caodi|meadow
Wind|m|Winde|风|feng|wind
Wolke|f|Wolken|云|yun|cloud
Gewitter|n|Gewitter|雷雨 雷暴|leiyu leibao|thunderstorm
Stern|m|Sterne|星星|xingxing|star
Mond|m|Monde|月亮 月球|yueliang yueqiu|moon
Licht|n|Lichter|光 灯光 灯|guang dengguang deng|light
Luft|f|-|空气|kongqi|air
Grad|m|-|度 度数|du dushu|degree
Temperatur|f|Temperaturen|温度|wendu|temperature
Umwelt|f|-|环境|huanjing|environment
Tier|n|Tiere|动物|dongwu|animal
Vogel|m|Vögel|鸟 小鸟|niao xiaoniao|bird
Pferd|n|Pferde|马|ma|horse
Kuh|f|Kühe|牛 奶牛|niu nainiu|cow
Huhn|n|Hühner|鸡|ji|chicken
Schwein|n|Schweine|猪|zhu|pig
Bär|m|Bären|熊|xiong|bear
Hase|m|Hasen|兔子 兔|tuzi tu|hare
Pflanze|f|Pflanzen|植物|zhiwu|plant
Arzttermin|m|Arzttermine|预约看病|yuyuekanbing|doctor_appointment
Patient|m|Patienten|男病人 病人|nanbingren bingren|patient
Patientin|f|Patientinnen|女病人 病人|nvbingren bingren|patient
Gesundheit|f|-|健康|jiankang|health
Krankheit|f|Krankheiten|疾病 病|jibing bing|illness disease
Medikament|n|Medikamente|药 药物|yao yaowu|medicine medication
Tablette|f|Tabletten|药片|yaopian|tablet pill
Schmerz|m|Schmerzen|疼痛 痛|tengtong tong|pain
Fieber|n|-|发烧|fashao|fever
Erkältung|f|Erkältungen|感冒|ganmao|cold
Husten|m|-|咳嗽|kesou|cough
Kopf|m|Köpfe|头|tou|head
Auge|n|Augen|眼睛 眼|yanjing yan|eye
Ohr|n|Ohren|耳朵 耳|erduo er|ear
Nase|f|Nasen|鼻子|bizi|nose
Mund|m|Münder|嘴 嘴巴|zui zuiba|mouth
Zahn|m|Zähne|牙齿|yachi|tooth teeth
Hals|m|Hälse|脖子 嗓子|bozi sangzi|neck throat
Rücken|m|Rücken|背 背部|bei beibu|back
Bauch|m|Bäuche|肚子 腹部|duzi fubu|belly stomach
Hand|f|Hände|手|shou|hand
Finger|m|Finger|手指|shouzhi|finger
Arm|m|Arme|胳膊 手臂|gebo shoubi|arm
Bein|n|Beine|腿|tui|leg
Fuß|m|Füße|脚|jiao|foot feet
Herz|n|Herzen|心 心脏|xin xinzang|heart
Körper|m|Körper|身体|shenti|body
Haar|n|Haare|头发|toufa|hair
Gesicht|n|Gesichter|脸|lian|face
Hunger|m|-|饥饿 饿|jie e|hunger hungry
Durst|m|-|口渴 渴|kouke ke|thirst thirsty
Mittagessen|n|Mittagessen|午餐 午饭|wucan wufan|lunch
Abendessen|n|Abendessen|晚餐 晚饭|wancan wanfan|dinner
Getränk|n|Getränke|饮料|yinliao|drink beverage
Flasche|f|Flaschen|瓶子 瓶|pingzi ping|bottle
Teller|m|Teller|盘子|panzi|plate
Löffel|m|Löffel|勺子 汤匙|shaozi tangchi|spoon
Gabel|f|Gabeln|叉子|chazi|fork
Messer|n|Messer|刀 餐刀|dao candao|knife
Salz|n|-|盐|yan|salt
Zucker|m|-|糖 白糖|tang baitang|sugar
Butter|f|-|黄油|huangyou|butter
Öl|n|Öle|油|you|oil
Obst|n|-|水果|shuiguo|fruit
Banane|f|Bananen|香蕉|xiangjiao|banana
Orange|f|Orangen|橙子|chengzi|orange
Kartoffel|f|Kartoffeln|土豆 马铃薯|tudou malingshu|potato potatoes
Tomate|f|Tomaten|西红柿 番茄|xihongshi fanqie|tomato
Zwiebel|f|Zwiebeln|洋葱|yangcong|onion
Salat|m|Salate|沙拉|shala|salad
Pizza|f|Pizzen|披萨 比萨|pisa bisa|pizza
Hähnchen|n|Hähnchen|鸡肉 烤鸡|jirou kaoji|chicken
Wurst|f|Würste|香肠|xiangchang|sausage
Sandwich|n|Sandwiches|三明治|sanmingzhi|sandwich
Wein|m|Weine|葡萄酒 红酒|putaojiu hongjiu|wine
Schokolade|f|Schokoladen|巧克力|qiaokeli|chocolate
Eis|n|-|冰淇淋 冰|bingqilin bing|ice_cream ice
Bäckerei|f|Bäckereien|面包店|mianbaodian|bakery
Bäcker|m|Bäcker|面包师|mianbaoshi|baker
Kellner|m|Kellner|服务员 男服务员|fuwuyuan nanfuwuyuan|waiter
Kellnerin|f|Kellnerinnen|女服务员|nvfuwuyuan|waitress
Reservierung|f|Reservierungen|预订 订位|yuding dingwei|reservation
Trinkgeld|n|Trinkgelder|小费|xiaofei|tip
Kreditkarte|f|Kreditkarten|信用卡|xinyongka|credit_card
Bargeld|n|-|现金|xianjin|cash
Konto|n|Konten|账户 账号|zhanghu zhanghao|account
Euro|m|-|欧元|ouyuan|euro
Cent|m|-|分 欧分|fen oufen|cent
Kasse|f|Kassen|收银台|shouyintai|checkout
Quittung|f|Quittungen|收据|shouju|receipt
Angebot|n|Angebote|优惠 报价|youhui baojia|offer
Paket|n|Pakete|包裹|baoguo|package parcel
Post|f|-|邮局 邮政|youju youzheng|post post_office
Lieferung|f|Lieferungen|配送 送货|peisong songhuo|delivery
Produkt|n|Produkte|产品|chanpin|product
Bestellung|f|Bestellungen|订单 点单|dingdan diandan|order
Größe|f|Größen|尺码 大小|chima daxiao|size
Farbe|f|Farben|颜色|yanse|color colour
Kleid|n|Kleider|连衣裙|lianyiqun|dress
Hose|f|Hosen|裤子|kuzi|pants trousers
Hemd|n|Hemden|衬衫|chenshan|shirt
T-Shirt|n|T-Shirts|短袖 T恤|duanxiu txu|tshirt
Pullover|m|Pullover|毛衣|maoyi|sweater
Jacke|f|Jacken|夹克 外套|jiake waitao|jacket
Mantel|m|Mäntel|大衣|dayi|coat
Schuh|m|Schuhe|鞋 鞋子|xie xiezi|shoe shoes
Socke|f|Socken|袜子|wazi|sock
Hut|m|Hüte|帽子|maozi|hat
Regenschirm|m|Regenschirme|雨伞 伞|yusan san|umbrella
Kleidung|f|-|衣服 服装|yifu fuzhuang|clothing clothes
Toilette|f|Toiletten|厕所 卫生间|cesuo weishengjian|toilet restroom
Bad|n|Bäder|浴室|yushi|bathroom
Dusche|f|Duschen|淋浴|linyu|shower
Handtuch|n|Handtücher|毛巾|maojin|towel
Seife|f|Seifen|肥皂|feizao|soap
Schlafzimmer|n|Schlafzimmer|卧室|woshi|bedroom
Wohnzimmer|n|Wohnzimmer|客厅|keting|living_room
Balkon|m|Balkone|阳台|yangtai|balcony
Miete|f|Mieten|房租 租金|fangzu zujin|rent
Vermieter|m|Vermieter|房东|fangdong|landlord
Vermieterin|f|Vermieterinnen|女房东|nvfangdong|landlady
Nachbar|m|Nachbarn|邻居 男邻居|linju nanlinju|neighbor neighbour
Nachbarin|f|Nachbarinnen|女邻居|nvlinju|neighbor neighbour
Schrank|m|Schränke|柜子|guizi|wardrobe cupboard
Kühlschrank|m|Kühlschränke|冰箱|bingxiang|fridge refrigerator
Lampe|f|Lampen|灯 台灯|deng taideng|lamp
Sofa|n|Sofas|沙发|shafa|sofa couch
Waschmaschine|f|Waschmaschinen|洗衣机|xiyiji|washing_machine
Wand|f|Wände|墙|qiang|wall
Boden|m|Böden|地板 地面|diban dimian|floor
Dach|n|Dächer|屋顶|wuding|roof
Müll|m|-|垃圾|laji|trash rubbish
Name|m|Namen|名字 姓名|mingzi xingming|name
Vorname|m|Vornamen|名|ming|first_name
Nachname|m|Nachnamen|姓|xing|last_name surname
Nummer|f|Nummern|号码 编号|haoma bianhao|number
Telefonnummer|f|Telefonnummern|电话号码|dianhuahaoma|phone_number
Person|f|Personen|人 人员|ren renyuan|person
Mensch|m|Menschen|人 人类|ren renlei|human person people
Paar|n|Paare|一对 情侣|yidui qinglv|pair couple
Junge|m|Jungen|男孩|nanhai|boy
Baby|n|Babys|婴儿|yinger|baby
Sohn|m|Söhne|儿子|erzi|son
Tochter|f|Töchter|女儿|nver|daughter
Opa|m|Opas|爷爷 外公|yeye waigong|grandpa
Oma|f|Omas|奶奶 外婆|nainai waipo|grandma
Onkel|m|Onkel|叔叔 舅舅|shushu jiujiu|uncle
Tante|f|Tanten|阿姨 姑姑|ayi gugu|aunt
Gast|m|Gäste|客人|keren|guest
Hochzeit|f|Hochzeiten|婚礼|hunli|wedding
Besuch|m|Besuche|拜访 访问|baifang fangwen|visit
Hilfe|f|Hilfen|帮助 援助|bangzhu yuanzhu|help
Unterschied|m|Unterschiede|区别 差异|qubie chayi|difference
Regel|f|Regeln|规则|guize|rule
Liste|f|Listen|清单 列表|qingdan liebiao|list
Sache|f|Sachen|事情 东西|shiqing dongxi|thing
Ding|n|Dinge|东西 事物|dongxi shiwu|thing
Moment|m|Momente|片刻 时刻|pianke shike|moment
Zukunft|f|-|未来|weilai|future
Vergangenheit|f|-|过去|guoqu|past
Leben|n|-|生活 生命|shenghuo shengming|life
Alltag|m|-|日常生活 日常|richangshenghuo richang|everyday_life
Freizeit|f|-|空闲时间 业余时间|kongxianshijian yeyushijian|free_time
Mitglied|n|Mitglieder|成员 会员|chengyuan huiyuan|member
Gruppe|f|Gruppen|小组 群组 群|xiaozu qunzu qun|group
Qualität|f|Qualitäten|质量 品质|zhiliang pinzhi|quality
Erfolg|m|Erfolge|成功|chenggong|success
Sicherheit|f|Sicherheiten|安全 安全性|anquan anquanxing|safety security
Chance|f|Chancen|机会|jihui|chance opportunity
Geduld|f|-|耐心|naixin|patience
Risiko|n|Risiken|风险|fengxian|risk
Ratschlag|m|Ratschläge|建议 忠告|jianyi zhonggao|advice
Kontrolle|f|Kontrollen|检查 控制|jiancha kongzhi|control check
Arbeitserlaubnis|f|Arbeitserlaubnisse|工作许可|gongzuoxuke|work_permit
Formular|n|Formulare|表格 表单|biaoge biaodan|form
Dokument|n|Dokumente|文档 文件|wendang wenjian|document
Unterschrift|f|Unterschriften|签名|qianming|signature
Vorschlag|m|Vorschläge|建议 提议|jianyi tiyi|suggestion proposal
Information|f|Informationen|信息 资料|xinxi ziliao|information
Tradition|f|Traditionen|传统|chuantong|tradition
Kultur|f|Kulturen|文化|wenhua|culture
Wegweiser|m|Wegweiser|路标|lubiao|signpost
Kaution|f|Kautionen|押金 租房押金|yajin zufangyajin|deposit security_deposit
Mietvertrag|m|Mietverträge|租房合同 租约 租赁合同|zufanghetong zuyue zulinhetong|lease rental_agreement
Kündigung|f|Kündigungen|解约 辞职 解约通知|jieyue cizhi jieyuetongzhi|termination cancellation_notice
Krankenversicherung|f|Krankenversicherungen|医保 医疗保险|yibao yiliaobaoxian|health_insurance
Bescheinigung|f|Bescheinigungen|证明书 证明文件|zhengmingshu zhengmingwenjian|certificate
Aufenthaltstitel|m|Aufenthaltstitel|居留证 居留身份|juliuzheng juliushenfen|residence_title
Aufenthaltserlaubnis|f|Aufenthaltserlaubnisse|居留许可 居住许可|juliuxuke juzhuxuke|residence_permit
Anmeldung|f|Anmeldungen|登记 注册 报名|dengji zhuce baoming|registration
Rathaus|n|Rathäuser|市政厅|shizhengting|town_hall city_hall
Bürgeramt|n|Bürgerämter|市民服务中心 市民局|shiminfuwuzhongxin shiminju|citizens_office
Hausarzt|m|Hausärzte|家庭医生 全科医生|jiatingyisheng quankeyisheng|family_doctor
Hausärztin|f|Hausärztinnen|女家庭医生|nvjiatingyisheng|female_family_doctor
Zahnarzt|m|Zahnärzte|牙医 牙科医生|yayi yakeyisheng|dentist
Zahnärztin|f|Zahnärztinnen|女牙医|nvyayi|female_dentist
Notaufnahme|f|Notaufnahmen|急诊室 急诊|jizhenshi jizhen|emergency_room
Sprechstunde|f|Sprechstunden|门诊时间 答疑时间|menzhenshijian dayishijian|consultation_hour office_hours
Überweisung|f|Überweisungen|转账 汇款 转诊单|zhuanzhang huikuan zhuanzhendan|bank_transfer referral
Bewerbungsgespräch|n|Bewerbungsgespräche|求职面试 面试|qiuzhimianshi mianshi|job_interview
Rückmeldung|f|Rückmeldungen|反馈 回复|fankui huifu|feedback response
Zugausfall|m|Zugausfälle|列车取消 火车停运|liechequxiao huochetingyun|train_cancellation
Fahrplan|m|Fahrpläne|时刻表 列车时刻表|shikebiao liecheshikebiao|timetable
Anschlusszug|m|Anschlusszüge|换乘列车 接驳列车|huanchenglieche jiebolieche|connecting_train
Auskunft|f|Auskünfte|咨询 信息咨询|zixun xinxizixun|information_desk
Kleingeld|n|-|零钱 硬币零钱|lingqian yingbilingqian|small_change
Wechselgeld|n|-|找零|zhaoling|change_in_cash
Terminvereinbarung|f|Terminvereinbarungen|预约安排|yuyueanpai|appointment_scheduling
Internetverbindung|f|Internetverbindungen|网络连接|wangluolianjie|internet_connection
Ladekabel|n|Ladekabel|充电线|chongdianxian|charging_cable
Steckdose|f|Steckdosen|插座 电源插座|chazuo dianyuanchazuo|socket power_outlet
Adapter|m|Adapter|转接头 适配器|zhuanjietou shipeiqi|adapter
Rezept|n|Rezepte|处方 食谱|chufang shipu|prescription recipe
Mehrwertsteuer|f|-|增值税|zengzhishui|vat
Probezeit|f|Probezeiten|试用期|shiyongqi|probation_period
Schlüsselbund|m|Schlüsselbunde|钥匙串|yaoshichuan|key_ring
Rückfahrt|f|Rückfahrten|返程 回程|fancheng huicheng|return_trip
Wohnheim|n|Wohnheime|宿舍 学生宿舍|sushe xueshengsushe|dorm dormitory
Untermiete|f|-|转租|zhuanzu|sublease
Drucker|m|Drucker|打印机|dayinji|printer
Scanner|m|Scanner|扫描仪|saomiaoyi|scanner
Schreibtisch|m|Schreibtische|书桌 办公桌|shuzhuo bangongzhuo|desk
Monitor|m|Monitore|显示器|xianshiqi|monitor
Kabel|n|Kabel|线缆 电缆|xianlan dianlan|cable
Kopierer|m|Kopierer|复印机|fuyinji|copier photocopier
Kopie|f|Kopien|复印件 副本|fuyinjian fuben|copy
Schicht|f|Schichten|班次 轮班|banci lunban|shift
Nachtschicht|f|Nachtschichten|夜班|yeban|night_shift
Frühschicht|f|Frühschichten|早班|zaoban|early_shift
Mitternacht|f|-|午夜 半夜|wuye banye|midnight
Besprechungsraum|m|Besprechungsräume|会议室|huiyishi|meeting_room
Anmeldungstermin|m|Anmeldungstermine|登记时间|dengjishijian|registration_appointment
Frist|f|Fristen|期限 截止日期|qixian jiezhiriqi|deadline
Rückfrage|f|Rückfragen|追问 后续问题|zhuiwen houxuwenti|follow_up_question
Bestätigung|f|Bestätigungen|确认信 确认函|querenxin querenhan|confirmation
Abwesenheit|f|Abwesenheiten|缺席 外出|quexi waichu|absence
Zugang|m|Zugänge|入口通道 访问权限|rukoutongdao fangwenquanxian|access
Haushalt|m|Haushalte|家务 家庭开支|jiawu jiatingkaizhi|household
Wäsche|f|-|换洗衣物 衣物|huanxiyifu yiwu|laundry
Wäscheständer|m|Wäscheständer|晾衣架|liangyijia|drying_rack
Trockner|m|Trockner|烘干机|hongganji|dryer
Waschmittel|n|Waschmittel|洗衣液 洗衣粉|xiyiye xiyifen|detergent
Geschirr|n|-|餐具 碗碟|canju wandie|dishes tableware
Spülmaschine|f|Spülmaschinen|洗碗机|xiwanji|dishwasher
Herd|m|Herde|炉灶 灶台|luzao zaotai|stove
Backofen|m|Backöfen|烤箱|kaoxiang|oven
Wasserkocher|m|Wasserkocher|电热水壶|dianreshuihu|kettle
Heizung|f|Heizungen|暖气 供暖|nuanqi gongnuan|heating
Strom|m|Ströme|电 电流|dian dianliu|electricity
Reparatur|f|Reparaturen|维修 修理|weixiu xiuli|repair
Hausmeister|m|Hausmeister|楼管 管理员|louguan guanliyuan|caretaker
Umzug|m|Umzüge|搬家|banjia|move moving_house
Karton|m|Kartons|纸箱|zhixiang|cardboard_box
Ball|m|Bälle|球 皮球|qiu piqiu|ball
Spielplatz|m|Spielplätze|游乐场 儿童游乐场|youlechang ertongyoulechang|playground
Garage|f|Garagen|车库|cheku|garage
Jackentasche|f|Jackentaschen|衣兜 上衣口袋|yidou shangyikoudai|jacket_pocket
Rückweg|m|Rückwege|回程 回去的路|huicheng huiqudelu|way_back
Mehl|n|-|面粉|mianfen|flour
Zitrone|f|Zitronen|柠檬|ningmeng|lemon
Bauchschmerz|m|Bauchschmerzen|腹痛 肚子疼 肚子痛|futong duziteng duzitong|abdominal_pain stomachache
Zahnschmerz|m|Zahnschmerzen|牙疼 牙痛|yateng yatong|toothache
Halsschmerz|m|Halsschmerzen|嗓子疼 喉咙痛 喉咙疼|sangziteng houlongtong houlongteng|sore_throat
Rückenschmerz|m|Rückenschmerzen|背疼 背痛 腰疼|beiteng beitong yaoteng|backache
Krankmeldung|f|Krankmeldungen|病假通知 请病假|bingjiatongzhi qingbingjia|sick_note
Attest|n|Atteste|医生证明 诊断证明|yishengzhengming zhenduanzhengming|medical_certificate
Schmerzmittel|n|Schmerzmittel|止痛药|zhitongyao|painkiller
Versichertenkarte|f|Versichertenkarten|医保卡|yibaoka|insurance_card
Allergie|f|Allergien|过敏|guomin|allergy
Schlaf|m|-|睡眠|shuimian|sleep
Erklärung|f|Erklärungen|解释 说明|jieshi shuoming|explanation
Bankkarte|f|Bankkarten|银行卡|yinhangka|bank_card
Bankkonto|n|Bankkonten|银行账户|yinhangzhanghu|bank_account
Kontostand|m|Kontostände|账户余额 余额|zhanghuyue yue|account_balance
Geldautomat|m|Geldautomaten|取款机 自动取款机|qukuanji zidongqukuanji|atm
Kontoauszug|m|Kontoauszüge|银行对账单 银行流水|yinhangduizhangdan yinhangliushui|bank_statement
Lastschrift|f|Lastschriften|直接扣款 自动扣款|zhijiekoukuan zidongkoukuan|direct_debit
Dauerauftrag|m|Daueraufträge|定期转账|dingqizhuanzhang|standing_order
Betrag|m|Beträge|金额 款项|jine kuanxiang|amount
Mahnung|f|Mahnungen|催款单 催款通知|cuikuandan cuikuantongzhi|payment_reminder
Gebühr|f|Gebühren|费用 手续费|feiyong shouxufei|fee
Kassenbon|m|Kassenbons|购物小票 小票|gouwuxiaopiao xiaopiao|sales_receipt
Rabatt|m|Rabatte|折扣|zhekou|discount
Paketstation|f|Paketstationen|快递柜 包裹站|kuaidigui baoguozhan|parcel_locker
Postfiliale|f|Postfilialen|邮政网点|youzhengwangdian|post_office
Sendung|f|Sendungen|寄件 邮件包裹|jijian youjianbaoguo|shipment
Sendungsnummer|f|Sendungsnummern|快递单号 运单号|kuaididanhao yundanhao|tracking_number
Rückgabe|f|Rückgaben|归还 退货|guihuan tuihuo|return_of_goods
Versand|m|-|发货 寄送|fahuo jisong|shipping
Lieferzeit|f|Lieferzeiten|交货时间 配送时间|jiaohuoshijian peisongshijian|delivery_time
Kundenservice|m|-|客服 客户服务|kefu kehufuwu|customer_service
Reklamation|f|Reklamationen|投诉 索赔|tousu suopei|complaint
Ersatz|m|-|替代品 替换|tidaipin tihuan|replacement
Ersatzteil|n|Ersatzteile|备件 零配件|beijian lingpeijian|spare_part
Handyladegerät|n|Handyladegeräte|手机充电器|shoujichongdianqi|phone_charger
Netzteil|n|Netzteile|电源适配器|dianyuanshipeiqi|power_adapter
Speicherplatz|m|-|存储空间|cunchukongjian|storage_space
Datenvolumen|n|-|流量 手机流量|liuliang shoujiliuliang|data_allowance
Benutzername|m|Benutzernamen|用户名|yonghuming|username
Bildschirmfoto|n|Bildschirmfotos|屏幕截图 截图|pingmujietu jietu|screenshot
Arbeitgeber|m|Arbeitgeber|雇主|guzhu|employer
Vorstellungsgespräch|n|Vorstellungsgespräche|面试 求职面试|mianshi qiuzhimianshi|job_interview
Praktikum|n|Praktika|实习|shixi|internship
Gehaltsabrechnung|f|Gehaltsabrechnungen|工资单|gongzidan|payslip
Kündigungsfrist|f|Kündigungsfristen|解约通知期|jieyuetongzhiqi|notice_period
Arbeitsvertrag|m|Arbeitsverträge|劳动合同 工作合同|laodonghetong gongzuohetong|employment_contract
Urlaubstag|m|Urlaubstage|休假日|xiujiari|vacation_day
Studiengang|m|Studiengänge|大学专业|daxuezhuanye|degree_program
Abschluss|m|Abschlüsse|毕业 学历|biye xueli|graduation
Hausarbeit|f|Hausarbeiten|课程论文 家务|kechenglunwen jiawu|term_paper
Prüfungsamt|n|Prüfungsämter|考试办公室|kaoshibangongshi|examination_office
Nachhilfe|f|-|补习 辅导|buxi fudao|tutoring
Stipendium|n|Stipendien|奖学金|jiangxuejin|scholarship
Aufenthalt|m|Aufenthalte|停留 逗留|tingliu douliu|stay
Anmeldebestätigung|f|Anmeldebestätigungen|登记确认 注册确认|dengjiqueren zhucequeren|registration_confirmation
Stadtverwaltung|f|Stadtverwaltungen|市政府 市政管理部门|shizhengfu shizhengguanlibumen|city_administration
Ausländerbehörde|f|Ausländerbehörden|外管局 外国人管理局|waiguanju waiguorenguanliju|immigration_office
Aufenthaltsgenehmigung|f|Aufenthaltsgenehmigungen|居留许可|juliuxuke|residence_authorization
Meldebescheinigung|f|Meldebescheinigungen|住址登记证明|zhuzhidengjizhengming|registration_certificate
Personalausweis|m|Personalausweise|身份证|shenfenzheng|id_card
Reisepass|m|Reisepässe|旅行护照 护照|lvxinghuzhao huzhao|passport
Nachweis|m|Nachweise|证明 证明材料|zhengming zhengmingcailiao|proof_document
Beglaubigung|f|Beglaubigungen|认证 公证认证|renzheng gongzhengrenzheng|certification
Einwohnermeldeamt|n|Einwohnermeldeämter|居民登记处|jumindengjichu|residents_registration_office
Mietwohnung|f|Mietwohnungen|出租公寓|chuzugongyu|rental_apartment
Nebenkostenabrechnung|f|Nebenkostenabrechnungen|杂费账单|zafeizhangdan|utility_bill
Wohnungsbesichtigung|f|Wohnungsbesichtigungen|看房|kanfang|apartment_viewing
Besichtigung|f|Besichtigungen|实地参观|shidicanguan|viewing
Mitbewohner|m|Mitbewohner|室友 男室友|shiyou nanshiyou|roommate
Mitbewohnerin|f|Mitbewohnerinnen|女室友|nvshiyou|female_roommate
Untermieter|m|Untermieter|转租房客|zhuanzufangke|subtenant
Hausordnung|f|Hausordnungen|住户守则|zhuhushouze|house_rules
Mietpreis|m|Mietpreise|租价|zujia|rental_price
Kaltmiete|f|Kaltmieten|冷租 净租金|lengzu jingzujin|basic_rent
Warmmiete|f|Warmmieten|暖租|nuanzu|rent_with_heating
Handwerker|m|Handwerker|工匠 维修工|gongjiang weixiugong|craftsman
Handwerkerin|f|Handwerkerinnen|女工匠|nvgongjiang|craftswoman
Mieterin|f|Mieterinnen|女租客|nvzuke|female_tenant
Glühbirne|f|Glühbirnen|灯泡|dengpao|light_bulb
Klingel|f|Klingeln|铃铛|lingdang|bell
Türklingel|f|Türklingeln|门铃|menling|doorbell
Haustür|f|Haustüren|入户门|ruhumen|front_door
Wohnungsschlüssel|m|Wohnungsschlüssel|房门钥匙|fangmenyaoshi|apartment_key
Schloss|n|Schlösser|锁 门锁|suo mensuo|lock
Steckdosenleiste|f|Steckdosenleisten|插线板|chaxianban|power_strip
Internetanschluss|m|Internetanschlüsse|宽带 网络连接|kuandai wangluolianjie|internet_connection
Wasserflasche|f|Wasserflaschen|水瓶|shuiping|water_bottle
Spülmittel|n|Spülmittel|洗洁精|xijiejing|dish_soap
Mülltonne|f|Mülltonnen|垃圾桶|lajitong|trash_can
Haushaltsgerät|n|Haushaltsgeräte|家电|jiadian|household_appliance
Kissen|n|Kissen|枕头|zhentou|pillow
Bettwäsche|f|-|床上用品|chuangshangyongpin|bed_linen
Duschgel|n|Duschgele|沐浴露|muyulu|shower_gel
Ladestation|f|Ladestationen|充电站|chongdianzhan|charging_station
Gepäckstück|n|Gepäckstücke|行李件|xinglijian|piece_of_luggage
Sitzplatz|m|Sitzplätze|座席 座位|zuoxi zuowei|seat
Fahrgast|m|Fahrgäste|乘客|chengke|passenger
Fahrschein|m|Fahrscheine|乘车票 车票|chengchepiao chepiao|travel_ticket
Tageskarte|f|Tageskarten|日票 一日票|ripiao yiripiao|day_ticket
Monatskarte|f|Monatskarten|月票|yuepiao|monthly_pass
Hauptbahnhof|m|Hauptbahnhöfe|中央火车站 火车总站|zhongyanghuochezhan huochezongzhan|central_station
Fahrkartenautomat|m|Fahrkartenautomaten|自动售票机|zidongshoupiaoji|ticket_machine
Hinflug|m|Hinflüge|去程航班|quchenghangban|outbound_flight
Hinweg|m|Hinwege|去程|qucheng|outward_journey
Wegbeschreibung|f|Wegbeschreibungen|路线说明 指路|luxianshuoming zhilu|directions
Umleitung|f|Umleitungen|绕行 改道|raoxing gaidao|detour
Fahrradwerkstatt|f|Fahrradwerkstätten|自行车修理店|zixingchexiulidian|bike_shop
Fahrradhelm|m|Fahrradhelme|自行车头盔|zixingchetoukui|bike_helmet
Regenjacke|f|Regenjacken|雨衣|yuyi|rain_jacket
Ladenschluss|m|-|商店关门时间|shangdianguanmenshijian|closing_time
Biergarten|m|Biergärten|啤酒花园|pijiuhuayuan|beer_garden
Leitungswasser|n|-|自来水|zilaishui|tap_water
Nachspeise|f|Nachspeisen|餐后甜点|canhoutiandian|dessert
Versehen|n|Versehen|疏忽|shuhu|oversight
Wortschatz|m|Wortschätze|词汇量 词汇|cihuiliang cihui|vocabulary
Eingabemethode|f|Eingabemethoden|输入法|shurufa|input_method
Korrektur|f|Korrekturen|纠正 修正|jiuzheng xiuzheng|correction
Zusammenfassung|f|Zusammenfassungen|总结 摘要|zongjie zhaiyao|summary
Zusammenhang|m|Zusammenhänge|关联 上下文|guanlian shangxiawen|connection context
`

// Present singular and second-person plural are explicit, including stem changes.
const verbs = `
fahren|fahre fährst fährt fahrt gefahren|乘车 驾驶 开车 坐车|chengche jiashi kaiche zuoche|drive ride
gehen|gehe gehst geht geht gegangen|走 去 走路|zou qu zoulu|go walk
kommen|komme kommst kommt kommt gekommen|来 到来|lai daolai|come
bleiben|bleibe bleibst bleibt bleibt geblieben|停留 留下|tingliu liuxia|stay remain
fliegen|fliege fliegst fliegt fliegt geflogen|飞 坐飞机|fei zuofeiji|fly
reisen|reise reist reist reist gereist|旅行 旅游|lvxing lüxing lvyou|travel
laufen|laufe läufst läuft lauft gelaufen|跑 跑步|pao paobu|run
warten|warte wartest wartet wartet gewartet|等待 等|dengdai deng|wait
frühstücken|frühstücke frühstückst frühstückt frühstückt gefrühstückt|吃早饭 吃早餐|chizaofan chizaocan|have_breakfast
kaufen|kaufe kaufst kauft kauft gekauft|买 购买|mai goumai|buy purchase
brauchen|brauche brauchst braucht braucht gebraucht|需要|xuyao|need
bestellen|bestelle bestellst bestellt bestellt bestellt|点餐 订购 点|diancan dinggou dian|order
bezahlen|bezahle bezahlst bezahlt bezahlt bezahlt|付钱 付款|fuqian fukuan|pay
essen|esse isst isst esst gegessen|吃 吃饭|chi chifan|eat
trinken|trinke trinkst trinkt trinkt getrunken|喝|he|drink
kochen|koche kochst kocht kocht gekocht|做饭 烹饪|zuofan pengren|cook
nehmen|nehme nimmst nimmt nehmt genommen|拿 乘坐|na chengzuo|take
geben|gebe gibst gibt gebt gegeben|给|gei|give
bringen|bringe bringst bringt bringt gebracht|带来|dailai|bring
sehen|sehe siehst sieht seht gesehen|看见 看|kanjian kan|see watch
finden|finde findest findet findet gefunden|找到 觉得|zhaodao juede|find
suchen|suche suchst sucht sucht gesucht|寻找 找|xunzhao zhao|search look_for
lesen|lese liest liest lest gelesen|阅读 读 看书|yuedu du kanshu|read
schreiben|schreibe schreibst schreibt schreibt geschrieben|写 写作|xie xiezuo|write
lernen|lerne lernst lernt lernt gelernt|学习 学|xuexi xue|learn study
sprechen|spreche sprichst spricht sprecht gesprochen|说 说话|shuo shuohua|speak talk
fragen|frage fragst fragt fragt gefragt|问 提问|wen tiwen|ask
antworten|antworte antwortest antwortet antwortet geantwortet|回答|huida|answer
verstehen|verstehe verstehst versteht versteht verstanden|理解 明白 听懂|lijie mingbai tingdong|understand
hören|höre hörst hört hört gehört|听 听见|ting tingjian|hear listen
wissen|weiß weißt weiß wisst gewusst|知道|zhidao|know
kennen|kenne kennst kennt kennt gekannt|认识 熟悉|renshi shuxi|know
denken|denke denkst denkt denkt gedacht|思考 想|sikao xiang|think
vergessen|vergesse vergisst vergisst vergesst vergessen|忘记 忘|wangji wang|forget
helfen|helfe hilfst hilft helft geholfen|帮助 帮|bangzhu bang|help
arbeiten|arbeite arbeitest arbeitet arbeitet gearbeitet|工作|gongzuo|work
spielen|spiele spielst spielt spielt gespielt|玩 演奏|wan yanzou|play
treffen|treffe triffst trifft trefft getroffen|见面 遇见|jianmian yujian|meet
besuchen|besuche besuchst besucht besucht besucht|拜访 参观|baifang canguan|visit
lieben|liebe liebst liebt liebt geliebt|爱|ai|love
mögen|mag magst mag mögt gemocht|喜欢|xihuan|like
wollen|will willst will wollt gewollt|想要 想|xiangyao xiang|want
können|kann kannst kann könnt gekonnt|能够 能 会|nenggou neng hui|can
müssen|muss musst muss müsst gemusst|必须 一定要|bixu yidingyao|must
dürfen|darf darfst darf dürft gedurft|获准 可以|huozhun keyi|may
sollen|soll sollst soll sollt gesollt|应该|yinggai|should
sein|bin bist ist seid gewesen|是|shi|be
haben|habe hast hat habt gehabt|有 拥有|you yongyou|have
werden|werde wirst wird werdet geworden|变成 成为|biancheng chengwei|become
machen|mache machst macht macht gemacht|做 制作|zuo zhizuo|make do
heißen|heiße heißt heißt heißt geheißen|叫 叫做|jiao jiaozuo|be_called
wohnen|wohne wohnst wohnt wohnt gewohnt|居住 住|juzhu zhu|live
schlafen|schlafe schläfst schläft schlaft geschlafen|睡觉 睡|shuijiao shui|sleep
stehen|stehe stehst steht steht gestanden|站立 站|zhanli zhan|stand
sitzen|sitze sitzt sitzt sitzt gesessen|坐|zuo|sit
leben|lebe lebst lebt lebt gelebt|生活 活着|shenghuo huozhe|live
sagen|sage sagst sagt sagt gesagt|说 告诉|shuo gaosu|say tell
reden|rede redest redet redet geredet|交谈 讲话|jiaotan jianghua|talk speak
erzählen|erzähle erzählst erzählt erzählt erzählt|讲述 讲故事|jiangshu jianggushi|tell narrate
erklären|erkläre erklärst erklärt erklärt erklärt|解释 说明|jieshi shuoming|explain
bedeuten|bedeute bedeutest bedeutet bedeutet bedeutet|意味 意思是|yiwei yisishi|mean
zeigen|zeige zeigst zeigt zeigt gezeigt|展示 给看|zhanshi geikan|show
schicken|schicke schickst schickt schickt geschickt|发送 寄|fasong ji|send
senden|sende sendest sendet sendet gesendet|发送 传送|fasong chuansong|send transmit
bekommen|bekomme bekommst bekommt bekommt bekommen|得到 收到|dedao shoudao|receive get
erhalten|erhalte erhältst erhält erhaltet erhalten|获得 收到|huode shoudao|receive obtain
rufen|rufe rufst ruft ruft gerufen|呼叫 喊|hujiao han|call shout
telefonieren|telefoniere telefonierst telefoniert telefoniert telefoniert|打电话 通话|dadianhua tonghua|phone call
chatten|chatte chattest chattet chattet gechattet|聊天 网聊|liaotian wangliao|chat
danken|danke dankst dankt dankt gedankt|感谢|ganxie|thank
grüßen|grüße grüßt grüßt grüßt gegrüßt|问候 打招呼|wenhou dazhaohu|greet
wünschen|wünsche wünschst wünscht wünscht gewünscht|祝愿 希望|zhuyuan xiwang|wish
hoffen|hoffe hoffst hofft hofft gehofft|希望 盼望|xiwang panwang|hope
meinen|meine meinst meint meint gemeint|认为 指的是|renwei zhideshi|mean think
glauben|glaube glaubst glaubt glaubt geglaubt|相信 觉得|xiangxin juede|believe
fühlen|fühle fühlst fühlt fühlt gefühlt|感觉 感受|ganjue ganshou|feel
fehlen|fehle fehlst fehlt fehlt gefehlt|缺少 不在|queshao buzai|missing lack
vermissen|vermisse vermisst vermisst vermisst vermisst|想念 思念|xiangnian sinian|miss
freuen|freue freust freut freut gefreut|使开心 高兴|shikaixin gaoxing|delight
lachen|lache lachst lacht lacht gelacht|笑 大笑|xiao daxiao|laugh
weinen|weine weinst weint weint geweint|哭 哭泣|ku kuqi|cry
lächeln|lächle lächelst lächelt lächelt gelächelt|微笑|weixiao|smile
wiederholen|wiederhole wiederholst wiederholt wiederholt wiederholt|重复 复习|chongfu fuxi|repeat review
üben|übe übst übt übt geübt|练习 训练|lianxi xunlian|practice practise
studieren|studiere studierst studiert studiert studiert|上大学 攻读|shangdaxue gongdu|study
unterrichten|unterrichte unterrichtest unterrichtet unterrichtet unterrichtet|教课 教授|jiaoke jiaoshou|teach
übersetzen|übersetze übersetzt übersetzt übersetzt übersetzt|翻译|fanyi|translate
buchstabieren|buchstabiere buchstabierst buchstabiert buchstabiert buchstabiert|拼写 逐字拼读|pinxie zhuzipindu|spell
erinnern|erinnere erinnerst erinnert erinnert erinnert|提醒 回忆|tixing huiyi|remind recall
merken|merke merkst merkt merkt gemerkt|注意到 记住|zhuyidao jizhu|notice
prüfen|prüfe prüfst prüft prüft geprüft|检查 审查|jiancha shencha|check examine
testen|teste testest testet testet getestet|测试|ceshi|test
verbessern|verbessere verbesserst verbessert verbessert verbessert|改进 改善|gaijin gaishan|improve
korrigieren|korrigiere korrigierst korrigiert korrigiert korrigiert|纠正 批改|jiuzheng pigai|correct
rechnen|rechne rechnest rechnet rechnet gerechnet|计算|jisuan|calculate
zählen|zähle zählst zählt zählt gezählt|数 计数|shu jishu|count
lösen|löse löst löst löst gelöst|解决 解开|jiejue jiekai|solve
beweisen|beweise beweist beweist beweist bewiesen|证明|zhengming|prove
forschen|forsche forschst forscht forscht geforscht|研究|yanjiu|research
entwickeln|entwickle entwickelst entwickelt entwickelt entwickelt|开发 发展|kaifa fazhan|develop
programmieren|programmiere programmierst programmiert programmiert programmiert|编程 写程序|biancheng xiechengxu|program code
tippen|tippe tippst tippt tippt getippt|打字 敲击|dazi qiaoji|type
drucken|drucke druckst druckt druckt gedruckt|打印|dayin|print
speichern|speichere speicherst speichert speichert gespeichert|保存|baocun|save
löschen|lösche löschst löscht löscht gelöscht|删除|shanchu|delete
kopieren|kopiere kopierst kopiert kopiert kopiert|复制|fuzhi|copy
öffnen|öffne öffnest öffnet öffnet geöffnet|打开 开门|dakai kaimen|open
schließen|schließe schließt schließt schließt geschlossen|关闭 关门|guanbi guanmen|close shut
beginnen|beginne beginnst beginnt beginnt begonnen|开始|kaishi|begin start
enden|ende endest endet endet geendet|结束|jieshu|end
planen|plane planst plant plant geplant|计划 规划|jihua guihua|plan
organisieren|organisiere organisierst organisiert organisiert organisiert|组织 安排|zuzhi anpai|organize
schaffen|schaffe schaffst schafft schafft geschafft|做到 完成|zuodao wancheng|manage accomplish
versuchen|versuche versuchst versucht versucht versucht|尝试 试试|changshi shishi|try
probieren|probiere probierst probiert probiert probiert|试 尝试 品尝|shi changshi pinchang|try taste
entscheiden|entscheide entscheidest entscheidet entscheidet entschieden|决定|jueding|decide
wählen|wähle wählst wählt wählt gewählt|选择|xuanze|choose select
ändern|ändere änderst ändert ändert geändert|改变 修改|gaibian xiugai|change
vergleichen|vergleiche vergleichst vergleicht vergleicht verglichen|比较 对比|bijiao duibi|compare
benutzen|benutze benutzt benutzt benutzt benutzt|使用 用|shiyong yong|use
nutzen|nutze nutzt nutzt nutzt genutzt|利用 使用|liyong shiyong|use
sparen|spare sparst spart spart gespart|节省 存钱|jiesheng cunqian|save
verdienen|verdiene verdienst verdient verdient verdient|挣钱 赚|zhengqian zhuan|earn
verkaufen|verkaufe verkaufst verkauft verkauft verkauft|卖 销售|mai xiaoshou|sell
zahlen|zahle zahlst zahlt zahlt gezahlt|支付 付|zhifu fu|pay
kosten|koste kostest kostet kostet gekostet|花费 价格是|huafei jiageshi|cost
buchen|buche buchst bucht bucht gebucht|预订 预定|yuding|book reserve
reservieren|reserviere reservierst reserviert reserviert reserviert|预订 订位|yuding dingwei|reserve
mieten|miete mietest mietet mietet gemietet|租 租用|zu zuyong|rent
schenken|schenke schenkst schenkt schenkt geschenkt|赠送 送礼|zengsong songli|give_as_gift
leihen|leihe leihst leiht leiht geliehen|借 借给|jie jiegei|lend borrow
tauschen|tausche tauschst tauscht tauscht getauscht|交换 兑换|jiaohuan duihuan|exchange
schmecken|schmecke schmeckst schmeckt schmeckt geschmeckt|尝起来 合口味|changqilai hekouwei|taste
backen|backe backst backt backt gebacken|烘焙 烤|hongbei kao|bake
schneiden|schneide schneidest schneidet schneidet geschnitten|切 剪|qie jian|cut
waschen|wasche wäschst wäscht wascht gewaschen|洗 清洗|xi qingxi|wash
putzen|putze putzt putzt putzt geputzt|打扫 清洁|dasao qingjie|clean
duschen|dusche duschst duscht duscht geduscht|淋浴 洗澡|linyu xizao|shower
tragen|trage trägst trägt tragt getragen|穿 携带|chuan xiedai|carry wear
passen|passe passt passt passt gepasst|适合 合身|shihe heshen|fit
legen|lege legst legt legt gelegt|平放 放下|pingfang fangxia|lay put
stellen|stelle stellst stellt stellt gestellt|竖放 摆放|shufang baifang|put place
liegen|liege liegst liegt liegt gelegen|躺 位于|tang weiyu|lie
hängen|hänge hängst hängt hängt gehangen|挂着|guazhe|hang
halten|halte hältst hält haltet gehalten|握住 停车|wozhu tingche|hold stop
lassen|lasse lässt lässt lasst gelassen|让 允许 留下|rang yunxu liuxia|let leave
ziehen|ziehe ziehst zieht zieht gezogen|拉 搬迁|la banqian|pull move
drücken|drücke drückst drückt drückt gedrückt|按 按压|an anya|press push
verlieren|verliere verlierst verliert verliert verloren|丢失 输|diushi shu|lose
gewinnen|gewinne gewinnst gewinnt gewinnt gewonnen|赢 赢得|ying yingde|win
rennen|renne rennst rennt rennt gerannt|奔跑 跑|benpao pao|run
schwimmen|schwimme schwimmst schwimmt schwimmt geschwommen|游泳|youyong|swim
wandern|wandere wanderst wandert wandert gewandert|徒步 远足|tubu yuanzu|hike
tanzen|tanze tanzt tanzt tanzt getanzt|跳舞|tiaowu|dance
singen|singe singst singt singt gesungen|唱歌 唱|changge chang|sing
malen|male malst malt malt gemalt|绘画 画画|huihua huahua|paint
zeichnen|zeichne zeichnest zeichnet zeichnet gezeichnet|画 绘制|hua huizhi|draw
filmen|filme filmst filmt filmt gefilmt|拍摄 录像|paishe luxiang|film
fotografieren|fotografiere fotografierst fotografiert fotografiert fotografiert|拍照 摄影|paizhao sheying|photograph
feiern|feiere feierst feiert feiert gefeiert|庆祝|qingzhu|celebrate
treiben|treibe treibst treibt treibt getrieben|从事 进行运动|congshi jinxingyundong|do_sports
erreichen|erreiche erreichst erreicht erreicht erreicht|到达 达到|daoda dadao|reach
verpassen|verpasse verpasst verpasst verpasst verpasst|错过 误车|cuoguo wuche|miss
wechseln|wechsle wechselst wechselt wechselt gewechselt|更换 换|genghuan huan|change switch
folgen|folge folgst folgt folgt gefolgt|跟随 跟着|gensui genzhe|follow
parken|parke parkst parkt parkt geparkt|停车|tingche|park
starten|starte startest startet startet gestartet|启动 出发|qidong chufa|start
landen|lande landest landet landet gelandet|降落|jiangluo|land
besichtigen|besichtige besichtigst besichtigt besichtigt besichtigt|游览 参观|youlan canguan|tour visit
verlassen|verlasse verlässt verlässt verlasst verlassen|离开|likai|leave
wachsen|wachse wächst wächst wachst gewachsen|生长 增长|shengzhang zengzhang|grow
fallen|falle fällst fällt fallt gefallen|落下 摔倒|luoxia shuaidao|fall
steigen|steige steigst steigt steigt gestiegen|上升 爬升|shangsheng pasheng|rise climb
scheinen|scheine scheinst scheint scheint geschienen|照耀 似乎|zhaoyao sihu|shine seem
passieren|passiere passierst passiert passiert passiert|发生|fasheng|happen
dauern|dauere dauerst dauert dauert gedauert|持续 耗时|chixu haoshi|last take_time
funktionieren|funktioniere funktionierst funktioniert funktioniert funktioniert|运转 起作用|yunzhuan qizuoyong|function work
stimmen|stimme stimmst stimmt stimmt gestimmt|正确 符合|zhengque fuhe|be_right
gefallen|gefalle gefällst gefällt gefallt gefallen|让人喜欢 讨人喜欢|rangrenxihuan taorenxihuan|please
gehören|gehöre gehörst gehört gehört gehört|属于|shuyu|belong
vertrauen|vertraue vertraust vertraut vertraut vertraut|信任|xinren|trust
erlauben|erlaube erlaubst erlaubt erlaubt erlaubt|允许 许可|yunxu xuke|allow
empfehlen|empfehle empfiehlst empfiehlt empfehlt empfohlen|推荐|tuijian|recommend
bieten|biete bietest bietet bietet geboten|提供|tigong|offer
bezweifeln|bezweifle bezweifelst bezweifelt bezweifelt bezweifelt|怀疑|huaiyi|doubt
erzielen|erziele erzielst erzielt erzielt erzielt|取得|qude|achieve
entdecken|entdecke entdeckst entdeckt entdeckt entdeckt|发现|faxian|discover
interessieren|interessiere interessierst interessiert interessiert interessiert|使感兴趣|shiganxingqu|interest
verändern|verändere veränderst verändert verändert verändert|改变 变化|gaibian bianhua|change
verbringen|verbringe verbringst verbringt verbringt verbracht|度过|duguo|spend_time
benötigen|benötige benötigst benötigt benötigt benötigt|需要 需求|xuyao xuqiu|require
beschreiben|beschreibe beschreibst beschreibt beschreibt beschrieben|描述|miaoshu|describe
diskutieren|diskutiere diskutierst diskutiert diskutiert diskutiert|讨论|taolun|discuss
bauen|baue baust baut baut gebaut|建造 建设|jianzao jianshe|build
sammeln|sammle sammelst sammelt sammelt gesammelt|收集|shouji|collect
entschuldigen|entschuldige entschuldigst entschuldigt entschuldigt entschuldigt|原谅 道歉|yuanliang daoqian|excuse
besprechen|bespreche besprichst bespricht besprecht besprochen|商量 讨论|shangliang taolun|discuss
unterschreiben|unterschreibe unterschreibst unterschreibt unterschreibt unterschrieben|签字 签名|qianzi qianming|sign
begrüßen|begrüße begrüßt begrüßt begrüßt begrüßt|欢迎 问候|huanying wenhou|greet
stören|störe störst stört stört gestört|打扰 干扰|darao ganrao|disturb
einkaufen|kaufe_ein kaufst_ein kauft_ein kauft_ein eingekauft|买东西 购物 买菜|maidongxi gouwu maicai|shop go_shopping
anrufen|rufe_an rufst_an ruft_an ruft_an angerufen|打电话 给人打电话|dadianhua geirendadianhua|call phone_someone
aufstehen|stehe_auf stehst_auf steht_auf steht_auf aufgestanden|起床 起立|qichuang qili|get_up stand_up
abholen|hole_ab holst_ab holt_ab holt_ab abgeholt|去接 取件 领取|qujie qujian lingqu|pick_up collect
umsteigen|steige_um steigst_um steigt_um steigt_um umgestiegen|换车 换乘 转车|huanche huancheng zhuanche|change_trains transfer
einsteigen|steige_ein steigst_ein steigt_ein steigt_ein eingestiegen|上车|shangche|get_on board
aussteigen|steige_aus steigst_aus steigt_aus steigt_aus ausgestiegen|下车|xiache|get_off
ankommen|komme_an kommst_an kommt_an kommt_an angekommen|抵达 到达|dida daoda|arrive
anfangen|fange_an fängst_an fängt_an fangt_an angefangen|着手 开始做|zhuoshou kaishizuo|start_doing
aufhören|höre_auf hörst_auf hört_auf hört_auf aufgehört|停止做 停下来|tingzhizuo tingxialai|stop_doing
mitbringen|bringe_mit bringst_mit bringt_mit bringt_mit mitgebracht|带来 带上|dailai daishang|bring_along
zurückkommen|komme_zurück kommst_zurück kommt_zurück kommt_zurück zurückgekommen|回来 返回|huilai fanhui|come_back
ausfüllen|fülle_aus füllst_aus füllt_aus füllt_aus ausgefüllt|填写 填表|tianxie tianbiao|fill_in fill_out
absagen|sage_ab sagst_ab sagt_ab sagt_ab abgesagt|取消预约 取消|quxiaoyuyue quxiao|cancel
verschieben|verschiebe verschiebst verschiebt verschiebt verschoben|改期 推迟|gaiqi tuichi|reschedule postpone
zurückrufen|rufe_zurück rufst_zurück ruft_zurück ruft_zurück zurückgerufen|回电话 回拨|huidianhua huibo|call_back
mitkommen|komme_mit kommst_mit kommt_mit kommt_mit mitgekommen|一起来 一起去|yiqilai yiqiqu|come_along
aufmachen|mache_auf machst_auf macht_auf macht_auf aufgemacht|开门 打开门|kaimen dakaimen|open_up
aufräumen|räume_auf räumst_auf räumt_auf räumt_auf aufgeräumt|收拾 整理房间|shoushi zhenglifangjian|tidy_up
einladen|lade_ein lädst_ein lädt_ein ladet_ein eingeladen|邀请 请客|yaoqing qingke|invite
anmelden|melde_an meldest_an meldet_an meldet_an angemeldet|办理登记 登记注册|banlidengji dengjizhuce|register
aufhängen|hänge_auf hängst_auf hängt_auf hängt_auf aufgehängt|晾起来 晾晒 挂起来|liangqilai liangshai guaqilai|hang_up hang_to_dry
ausdrucken|drucke_aus druckst_aus druckt_aus druckt_aus ausgedruckt|打印出来|dayinchulai|print_out
einscannen|scanne_ein scannst_ein scannt_ein scannt_ein eingescannt|扫描 扫描进去|saomiao saomiaojinqu|scan
anhängen|hänge_an hängst_an hängt_an hängt_an angehängt|附上 添加附件|fushang tianjiafujian|attach
herunterladen|lade_herunter lädst_herunter lädt_herunter ladet_herunter heruntergeladen|下载|xiazai|download
weiterleiten|leite_weiter leitest_weiter leitet_weiter leitet_weiter weitergeleitet|转发|zhuanfa|forward
bestätigen|bestätige bestätigst bestätigt bestätigt bestätigt|确认|queren|confirm
stornieren|storniere stornierst storniert storniert storniert|取消预订 退订|quxiaoyuding tuiding|cancel_booking
umziehen|ziehe_um ziehst_um zieht_um zieht_um umgezogen|搬迁 搬去|banqian banqu|move_house
abwaschen|wasche_ab wäschst_ab wäscht_ab wascht_ab abgewaschen|洗碗 清洗|xiwan qingxi|wash_up
spülen|spüle spülst spült spült gespült|冲洗 刷碗|chongxi shuawan|rinse
trocknen|trockne trocknest trocknet trocknet getrocknet|晾干 烘干|lianggan honggan|dry
reparieren|repariere reparierst repariert repariert repariert|修好 修理|xiuhao xiuli|repair fix
lüften|lüfte lüftest lüftet lüftet gelüftet|通风 换气|tongfeng huanqi|air_out
aufrufen|rufe_auf rufst_auf ruft_auf ruft_auf aufgerufen|调出 打开网页|diaochu dakaiwangye|open_page
bitten|bitte bittest bittet bittet gebeten|请求 恳请|qingqiu kenqing|ask_for
beantragen|beantrage beantragst beantragt beantragt beantragt|申请 申领|shenqing shenling|apply_for
vereinbaren|vereinbare vereinbarst vereinbart vereinbart vereinbart|约定 商定|yueding shangding|arrange
vereinfachen|vereinfache vereinfachst vereinfacht vereinfacht vereinfacht|简化|jianhua|simplify
kündigen|kündige kündigst kündigt kündigt gekündigt|解约 辞职|jieyue cizhi|terminate
überweisen|überweise überweist überweist überweist überwiesen|转账 汇款|zhuanzhang huikuan|transfer_money
untersuchen|untersuche untersuchst untersucht untersucht untersucht|检查身体 调查|jianchashenti diaocha|examine
überprüfen|überprüfe überprüfst überprüft überprüft überprüft|核实 核对|heshi hedui|verify
unterschätzen|unterschätze unterschätzt unterschätzt unterschätzt unterschätzt|低估|digu|underestimate
verbinden|verbinde verbindest verbindet verbindet verbunden|连接|lianjie|connect
verbieten|verbiete verbietest verbietet verbietet verboten|禁止|jinzhi|forbid
vermeiden|vermeide vermeidest vermeidet vermeidet vermieden|避免|bimian|avoid
verlängern|verlängere verlängerst verlängert verlängert verlängert|延长 续期|yanchang xuqi|extend
erstatten|erstatte erstattest erstattet erstattet erstattet|退还 报销|tuihuan baoxiao|reimburse
ersetzen|ersetze ersetzt ersetzt ersetzt ersetzt|替代 代替|tidai daiti|replace
empfangen|empfange empfängst empfängt empfangt empfangen|接收 接待|jieshou jiedai|receive
besorgen|besorge besorgst besorgt besorgt besorgt|购置 张罗|gouzhi zhangluo|obtain
vereinigen|vereinige vereinigst vereinigt vereinigt vereinigt|合并|hebing|unite
zuhören|höre_zu hörst_zu hört_zu hört_zu zugehört|倾听|qingting|listen
zustimmen|stimme_zu stimmst_zu stimmt_zu stimmt_zu zugestimmt|同意 赞同|tongyi zantong|agree
gratulieren|gratuliere gratulierst gratuliert gratuliert gratuliert|祝贺 恭喜|zhuhe gongxi|congratulate
widersprechen|widerspreche widersprichst widerspricht widersprecht widersprochen|反驳|fanbo|contradict
begegnen|begegne begegnest begegnet begegnet begegnet|偶遇|ouyu|encounter
vorbereiten|bereite_vor bereitest_vor bereitet_vor bereitet_vor vorbereitet|准备|zhunbei|prepare
vorstellen|stelle_vor stellst_vor stellt_vor stellt_vor vorgestellt|介绍 想象|jieshao xiangxiang|introduce
einreichen|reiche_ein reichst_ein reicht_ein reicht_ein eingereicht|提交 递交|tijiao dijiao|submit
abgeben|gebe_ab gibst_ab gibt_ab gebt_ab abgegeben|交上 交付|jiaoshang jiaofu|hand_in
abfahren|fahre_ab fährst_ab fährt_ab fahrt_ab abgefahren|发车 出发|fache chufa|depart
losfahren|fahre_los fährst_los fährt_los fahrt_los losgefahren|动身|dongshen|set_off
einziehen|ziehe_ein ziehst_ein zieht_ein zieht_ein eingezogen|搬入|banru|move_in
ausziehen|ziehe_aus ziehst_aus zieht_aus zieht_aus ausgezogen|搬出 脱下|banchu tuoxia|move_out
anbieten|biete_an bietest_an bietet_an bietet_an angeboten|提供 给出|tigong geichu|offer
mitnehmen|nehme_mit nimmst_mit nimmt_mit nehmt_mit mitgenommen|带上 带走|daishang daizou|take_along
zurückgeben|gebe_zurück gibst_zurück gibt_zurück gebt_zurück zurückgegeben|归还 退还|guihuan tuihuan|give_back
hochladen|lade_hoch lädst_hoch lädt_hoch ladet_hoch hochgeladen|上传|shangchuan|upload
aufladen|lade_auf lädst_auf lädt_auf ladet_auf aufgeladen|充电 充值|chongdian chongzhi|recharge
abheben|hebe_ab hebst_ab hebt_ab hebt_ab abgehoben|取钱 取款|quqian qukuan|withdraw
einschalten|schalte_ein schaltest_ein schaltet_ein schaltet_ein eingeschaltet|开启 开机|kaiqi kaiji|turn_on
ausschalten|schalte_aus schaltest_aus schaltet_aus schaltet_aus ausgeschaltet|关掉 关机|guandiao guanji|turn_off
abmelden|melde_ab meldest_ab meldet_ab meldet_ab abgemeldet|注销 登出|zhuxiao dengchu|log_out
teilnehmen|nehme_teil nimmst_teil nimmt_teil nehmt_teil teilgenommen|参加|canjia|participate
nachfragen|frage_nach fragst_nach fragt_nach fragt_nach nachgefragt|追问 询问|zhuiwen xunwen|inquire
umtauschen|tausche_um tauschst_um tauscht_um tauscht_um umgetauscht|换货|huanhuo|exchange_goods
ausprobieren|probiere_aus probierst_aus probiert_aus probiert_aus ausprobiert|试用 试试看|shiyong shishikan|try_out
nachschlagen|schlage_nach schlägst_nach schlägt_nach schlagt_nach nachgeschlagen|查阅 查词|chayue chaci|look_up
zusammenfassen|fasse_zusammen fasst_zusammen fasst_zusammen fasst_zusammen zusammengefasst|概括 总结|gaikuo zongjie|summarize
erkennen|erkenne erkennst erkennt erkennt erkannt|认出 识别|renchu shibie|recognize
vermuten|vermute vermutest vermutet vermutet vermutet|推测 猜想|tuice caixiang|suspect
begründen|begründe begründest begründet begründet begründet|论证 说明理由|lunzheng shuomingliyou|justify
anwenden|wende_an wendest_an wendet_an wendet_an angewendet|应用|yingyong|apply
wiedersehen|sehe_wieder siehst_wieder sieht_wieder seht_wieder wiedergesehen|再次见面|zaicijianmian|see_again
einschlafen|schlafe_ein schläfst_ein schläft_ein schlaft_ein eingeschlafen|入睡|rushui|fall_asleep
aufwachen|wache_auf wachst_auf wacht_auf wacht_auf aufgewacht|醒来|xinglai|wake_up
`
const adjectives = `
gut|besser am_besten|好 好的|hao haode|good
schlecht|schlechter am_schlechtesten|差 坏|cha huai|bad
schön|schöner am_schönsten|漂亮 美丽|piaoliang meili|beautiful pretty
groß|größer am_größten|大 高大|da gaoda|big large
klein|kleiner am_kleinsten|小|xiao|small little
alt|älter am_ältesten|老 旧|lao jiu|old
neu|neuer am_neuesten|新|xin|new
kalt|kälter am_kältesten|冷|leng|cold
warm|wärmer am_wärmsten|温暖 暖和|wennuan nuanhuo|warm
heiß|heißer am_heißesten|热 烫|re tang|hot
schnell|schneller am_schnellsten|快|kuai|fast quick
langsam|langsamer am_langsamsten|慢|man|slow
teuer|teurer am_teuersten|贵 昂贵|gui anggui|expensive
billig|billiger am_billigsten|便宜|pianyi|cheap
interessant|interessanter am_interessantesten|有趣 有意思|youqu youyisi|interesting
wichtig|wichtiger am_wichtigsten|重要|zhongyao|important
einfach|einfacher am_einfachsten|简单|jiandan|easy simple
schwer|schwerer am_schwersten|困难 重|kunnan zhong|difficult heavy
müde|müder am_müdesten|累 疲倦|lei pijuan|tired
gern|lieber am_liebsten|乐意 喜欢|leyi xihuan|gladly
leicht|leichter am_leichtesten|容易 轻|rongyi qing|easy light
schwierig|schwieriger am_schwierigsten|困难 难|kunnan nan|difficult
lang|länger am_längsten|长|chang|long
kurz|kürzer am_kürzesten|短 简短|duan jianduan|short
früh|früher am_frühesten|早|zao|early
spät|später am_spätesten|晚 迟|wan chi|late
jung|jünger am_jüngsten|年轻|nianqing|young
hoch|höher am_höchsten|高|gao|high tall
tief|tiefer am_tiefsten|深|shen|deep
weit|weiter am_weitesten|远|yuan|far
nah|näher am_nächsten|近|jin|near close
stark|stärker am_stärksten|强 强壮|qiang qiangzhuang|strong
schwach|schwächer am_schwächsten|弱|ruo|weak
hell|heller am_hellsten|明亮 亮|mingliang liang|bright
dunkel|dunkler am_dunkelsten|暗 黑暗|an heian|dark
laut|lauter am_lautesten|大声 吵|dasheng chao|loud
leise|leiser am_leisesten|小声 轻声|xiaosheng qingsheng|quiet
ruhig|ruhiger am_ruhigsten|安静 平静|anjing pingjing|calm quiet
sauber|sauberer am_saubersten|干净|ganjing|clean
schmutzig|schmutziger am_schmutzigsten|脏|zang|dirty
voll|voller am_vollsten|满 拥挤|man yongji|full
leer|leerer am_leersten|空 空的|kong kongde|empty
breit|breiter am_breitesten|宽|kuan|wide
eng|enger am_engsten|窄 紧|zhai jin|tight narrow
dick|dicker am_dicksten|厚 胖|hou pang|thick fat
dünn|dünner am_dünnsten|薄 瘦|bao shou|thin
süß|süßer am_süßesten|甜 可爱|tian keai|sweet cute
sauer|saurer am_sauersten|酸 生气|suan shengqi|sour angry
frisch|frischer am_frischesten|新鲜|xinxian|fresh
lecker|leckerer am_leckersten|美味 好吃 好喝|meiwei haochi haohe|delicious tasty
scharf|schärfer am_schärfsten|辣 锋利|la fengli|spicy sharp
weich|weicher am_weichsten|软|ruan|soft
hart|härter am_härtesten|硬 艰苦|ying jianku|hard
gesund|gesünder am_gesündesten|健康|jiankang|healthy
krank|kränker am_kränksten|生病 有病|shengbing youbing|sick ill
hungrig|hungriger am_hungrigsten|饥饿 饿|jie e|hungry
durstig|durstiger am_durstigsten|口渴 渴|kouke ke|thirsty
glücklich|glücklicher am_glücklichsten|幸福 快乐|xingfu kuaile|happy
froh|froher am_frohesten|高兴 开心|gaoxing kaixin|glad
traurig|trauriger am_traurigsten|悲伤 难过|beishang nanguo|sad
lustig|lustiger am_lustigsten|有趣 好笑|youqu haoxiao|funny
freundlich|freundlicher am_freundlichsten|友好 友善|youhao youshan|friendly
nett|netter am_nettesten|亲切 人好|qinqie renhao|nice
höflich|höflicher am_höflichsten|礼貌|limao|polite
ehrlich|ehrlicher am_ehrlichsten|诚实|chengshi|honest
geduldig|geduldiger am_geduldigsten|有耐心|younaixin|patient
klug|klüger am_klügsten|聪明|congming|smart clever
schlau|schlauer am_schlausten|机灵|jiling|clever
fleißig|fleißiger am_fleißigsten|勤奋 用功|qinfen yonggong|hardworking
nervös|nervöser am_nervösesten|紧张|jinzhang|nervous
zufrieden|zufriedener am_zufriedensten|满意|manyi|satisfied
bequem|bequemer am_bequemsten|舒服 方便|shufu fangbian|comfortable convenient
günstig|günstiger am_günstigsten|便宜 实惠|pianyi shihui|affordable
beliebt|beliebter am_beliebtesten|受欢迎|shouhuanying|popular
berühmt|berühmter am_berühmtesten|著名 有名|zhuming youming|famous
nützlich|nützlicher am_nützlichsten|有用|youyong|useful
praktisch|praktischer am_praktischsten|实用 方便|shiyong fangbian|practical
spannend|spannender am_spannendsten|精彩 令人兴奋|jingcai lingrenxingfen|exciting
langweilig|langweiliger am_langweiligsten|无聊|wuliao|boring
klar|klarer am_klarsten|清楚 清晰|qingchu qingxi|clear
sicher|sicherer am_sichersten|安全 确定|anquan queding|safe sure
gefährlich|gefährlicher am_gefährlichsten|危险|weixian|dangerous
genau|genauer am_genauesten|准确 精确|zhunque jingque|precise exact
offen|offener am_offensten|开放 敞开|kaifang changkai|open
frei|freier am_freiesten|有空 空闲 自由|youkong kongxian ziyou|free
intelligent|intelligenter am_intelligentesten|聪明 智能|congming zhineng|intelligent
vorsichtig|vorsichtiger am_vorsichtigsten|小心 谨慎|xiaoxin jinshen|careful
ehrgeizig|ehrgeiziger am_ehrgeizigsten|有抱负|youbaofu|ambitious
modern|moderner am_modernsten|现代|xiandai|modern
normal|normaler am_normalsten|正常|zhengchang|normal
reich|reicher am_reichsten|富有|fuyou|rich
arm|ärmer am_ärmsten|贫穷|pinqiong|poor
trocken|trockener am_trockensten|干燥 干|ganzao gan|dry
nass|nasser am_nassesten|湿|shi|wet
kühl|kühler am_kühlsten|凉爽|liangshuang|cool
windig|windiger am_windigsten|刮风 有风|guafeng youfeng|windy
sonnig|sonniger am_sonnigsten|晴朗 晴天|qinglang qingtian|sunny
mild|milder am_mildesten|温和|wenhe|mild
pünktlich|pünktlicher am_pünktlichsten|准时 守时|zhunshi shoushi|punctual
salzig|salziger am_salzigsten|咸 咸的|xian xiande|salty
neugierig|neugieriger am_neugierigsten|好奇 好奇的|haoqi haoqide|curious
`
const pronouns = `
ich|mich mir|我|wo|I
du|dich dir|你|ni|you
er|ihn ihm|他|ta|he
sie|sie ihr|她|ta|she
es|es ihm|它|ta|it
wir|uns uns|我们|women|we
ihr|euch euch|你们|nimen|you_all
sie|sie ihnen|他们 她们|tamen|they
Sie|Sie Ihnen|您 您们|nin ninmen|you_formal
`
const expressions = `
an|在旁 接触|zaipang jiechu|at
da|那儿 在场|naer nar zaichang|there
Eltern|父母 爸妈|fumu bama|parents
meine Eltern|我的父母|wodefumu|my_parents
das nächste Mal|下次|xiaci|next_time
mein|我的|wode|my
dein|你的|nide|your
ja|是的 对|shide dui|yes
nein|不 不是 不行|bu bushi buxing|no
warum|为什么|weishenme|why
wo|哪里 在哪|nali zaina|where
wann|什么时候|shenmeshihou|when
was|什么|shenme|what
wer|谁|shui shei|who
wie|怎么 如何|zenme ruhe|how
wie viel|多少|duoshao|how_much
mit|和…一起 用|heyiqi yong|with
für|为了 给|weile gei|for
auf|在…上 在上面|zaishang zaishangmian|on
in|在…里 在里面|zaili zailimian|in
bitte schön|不用谢|buyongxie|you_are_welcome
Ich liebe dich|我爱你|woaini|i_love_you
Es tut mir leid|对不起 很抱歉|duibuqi henbaoqian|i_am_sorry
Kein Problem|没问题|meiwenti|no_problem
Bis später|回头见 待会见|huitoujian daihuijian|see_you_later
Hallo|你好 嗨|nihao hai|hello hi
Guten Morgen|早上好 早安|zaoshanghao zaoan|good_morning
Guten Tag|你好 日安|nihao rian|good_day
Guten Abend|晚上好|wanshanghao|good_evening
Gute Nacht|晚安|wanan|good_night
Tschüss|再见 拜拜|zaijian baibai|bye goodbye
Auf Wiedersehen|再见|zaijian|goodbye
Bis morgen|明天见|mingtianjian|see_you_tomorrow
danke|谢谢|xiexie|thanks
Vielen Dank|非常感谢 谢谢|feichangganxie xiexie|thank_you
bitte|请 不客气|qing bukeqi|please
Entschuldigung|对不起 打扰一下|duibuqi daraoyixia|sorry excuse_me
Wie geht es dir?|你好吗|nihaoma|how_are_you
Ich hätte gern|我想要 我想点|woxiangyao woxiangdian|i_would_like
ich möchte|我想|woxiang|i_want
heute|今天|jintian|today
morgen|明天|mingtian|tomorrow
gestern|昨天|zuotian|yesterday
jetzt|现在|xianzai|now
hier|这里 这儿|zheli zheer zher|here
dort|那里|nali|there
immer|总是|zongshi|always
oft|经常|jingchang|often
zusammen|一起|yiqi|together
sehr|非常 很|feichang hen|very
auch|也|ye|also
nicht|不|bu|not
und|和|he|and
aber|但是|danshi|but
weil|因为|yinwei|because
zu Hause|在家|zaijia|at_home
nach Hause|回家|huijia|go_home
Berlin|柏林|bolin|berlin
München|慕尼黑|munihei|munich
Deutschland|德国|deguo|germany
China|中国|zhongguo|china
Deutsch|德语 德文|deyu dewen|german
Englisch|英语 英文|yingyu yingwen|english
Chinesisch|中文 汉语|zhongwen hanyu|chinese
gleich|马上 一会儿 就要|mashang yihuir jiuyao|soon right_away
sofort|立刻 马上|like mashang|immediately
gerade|正在 刚刚|zhengzai ganggang|currently right_now
schon|已经 早已|yijing zaoyi|already
noch|还 仍然|hai rengran|still yet
wieder|又 再|you zai|again
noch einmal|再一次 再来一次|zaiyici zailaiyici|once_again
nie|从不 从来不|congbu conglaibu|never
selten|很少|henshao|seldom rarely
manchmal|有时 有时候|youshi youshihou|sometimes
meistens|大多 通常|daduo tongchang|mostly
normalerweise|通常 一般|tongchang yiban|usually
fast|几乎 差一点|jihu chayidian|almost
wirklich|真的 确实|zhende queshi|really
vielleicht|也许 可能|yexu keneng|maybe perhaps
natürlich|当然 自然地|dangran zirandi|of_course naturally
leider|可惜 遗憾|kexi yihan|unfortunately
bestimmt|肯定 一定|kending yiding|certainly
wahrscheinlich|很可能 大概|henkeneng dagai|probably
eigentlich|其实 实际上|qishi shijishang|actually
ungefähr|大约 左右|dayue zuoyou|approximately about
genug|足够 够|zugou gou|enough
zum Beispiel|比如 例如 比方说|biru liru bifangshuo|for_example
hoffentlich|但愿 希望如此|danyuan xiwangruci|hopefully
sogar|甚至|shenzhi|even
trotzdem|尽管如此 仍然|jinguanruci rengran|nevertheless
also|所以 那么|suoyi name|so
deshalb|因此 所以|yinci suoyi|therefore
besonders|特别 尤其|tebie youqi|especially
nur|只 仅仅|zhi jinjin|only
ein bisschen|一点 一点点|yidian yidiandian|a_little
viel|很多 多|henduo duo|much a_lot
wenig|少 很少|shao henshao|little
mehr|更多 更|gengduo geng|more
weniger|更少|gengshao|less
alles|全部 一切|quanbu yiqie|everything
etwas|一些 某事|yixie moushi|something
nichts|什么都没有 没什么|shenmedoumeiyou meishenme|nothing
alle|大家 所有|dajia suoyou|all everyone
jemand|有人 某人|youren mouren|someone
niemand|没人 没有人|meiren meiyouren|nobody
jeder|每个人 每个|meigeren meige|everyone
beide|两个都 双方|lianggedou shuangfang|both
selbst|自己 本人|ziji benren|oneself
allein|独自 一个人|duzi yigeren|alone
überall|到处 哪里都|daochu nalidou|everywhere
nirgendwo|哪里都不|nalidoubu|nowhere
irgendwo|某处|mouchu|somewhere
vorne|前面 前边|qianmian qianbian|front
hinten|后面 后边|houmian houbian|behind
links|左边 左|zuobian zuo|left
rechts|右边 右|youbian you|right
geradeaus|直走 一直走|zhizou yizhizou|straight_ahead
oben|上面 楼上|shangmian loushang|upstairs
unten|下面 楼下|xiamian louxia|downstairs
drinnen|里面 室内|limian shinei|indoors
draußen|外面 户外|waimian huwai|outside
unterwegs|在路上 途中|zailushang tuzhong|on_the_way
online|在线|zaixian|online
offline|离线|lixian|offline
bald|很快 不久|henkuai bujiu|soon
später|稍后 晚点 以后|shaohou wandian yihou|later
vorhin|刚才|gangcai|earlier
damals|当时 那时候|dangshi nashihou|back_then
früher|以前 过去|yiqian guoqu|before formerly
zuerst|首先 先|shouxian xian|first
dann|然后 那时|ranhou nashi|then
danach|之后 然后|zhihou ranhou|afterwards
endlich|终于 最后|zhongyu zuihou|finally
plötzlich|突然|turan|suddenly
gleichzeitig|同时|tongshi|simultaneously
heute Morgen|今天早上 今早|jintianzaoshang jinzao|this_morning
heute Abend|今天晚上 今晚|jintianwanshang jinwan|tonight this_evening
morgen früh|明天早上 明早|mingtianzaoshang mingzao|tomorrow_morning
morgen Abend|明天晚上 明晚|mingtianwanshang mingwan|tomorrow_evening
gestern Abend|昨天晚上 昨晚|zuotianwanshang zuowan|last_night
übermorgen|后天|houtian|the_day_after_tomorrow
vorgestern|前天|qiantian|day_before_yesterday
morgens|每天早上 早晨时|meitianzaoshang zaochenshi|in_the_morning
abends|每天晚上 晚上时|meitianwanshang wanshangshi|in_the_evening
täglich|每天 每日|meitian meiri|daily
jeden Tag|每一天 天天 每天|meiyitian tiantian meitian|every_day
am Wochenende|在周末|zaizhoumo|on_the_weekend
diese Woche|这周 本周|zhezhou benzhou|this_week
nächste Woche|下周 下星期|xiazhou xiaxingqi|next_week
letzte Woche|上周 上星期|shangzhou shangxingqi|last_week
nächstes Jahr|明年|mingnian|next_year
letztes Jahr|去年|qunian|last_year
dieses Jahr|今年|jinnian|this_year
im Moment|目前 此刻|muqian cike|at_the_moment
in der Nähe|附近 在附近|fujin zaifujin|nearby
auf Deutsch|用德语 德语怎么说|yongdeyu deyuzenmeshuo|in_german
auf Englisch|用英语|yongyingyu|in_english
zu Fuß|步行 走路|buxing zoulu|on_foot
mit dem Zug|坐火车 乘火车|zuohuoche chenghuoche|by_train
mit dem Bus|坐公交 坐公交车|zuogongjiao zuogongjiaoche|by_bus
mit der U-Bahn|坐地铁 乘地铁|zuoditie chengditie|by_subway
mit dem Fahrrad|骑自行车 骑车|qizixingche qiche|by_bike
mit dem Auto|开车去 乘汽车|kaichequ chengqiche|by_car
nach Berlin|去柏林|qubolin|to_berlin
nach Deutschland|去德国|qudeguo|to_germany
im Büro|在办公室|zaibangongshi|at_the_office
bei der Arbeit|在工作 在上班|zaigongzuo zaishangban|at_work
im Hotel|在酒店|zaijiudian|at_the_hotel
im Restaurant|在餐厅|zaicanting|at_the_restaurant
am Bahnhof|在车站 在火车站|zaichezhan zaihuochezhan|at_the_station
zum Bahnhof|去火车站 去车站|quhuochezhan quchezhan|to_the_station
zum Flughafen|去机场|qujichang|to_the_airport
bis|直到 到|zhidao dao|until
seit|自从 从那时起|zicong congnashiqi|since
aus|来自 从里面|laizi conglimian|from
von|从 来自|cong laizi|of from
zu|到 去|dao qu|to
nach|去 之后|qu zhihou|to after
bei|在某人那里 在旁边|zaimourennali zaipangbian|at
ohne|没有 不带|meiyou budai|without
durch|穿过 通过|chuanguo tongguo|through
gegen|反对 大约|fandui dayue|against
vor|在之前 前面|zaizhiqian qianmian|before
hinter|在后面|zaihoumian|behind
neben|旁边 在旁边|pangbian zaipangbian|next_to
unter|在下面|zaixiamian|under
über|关于 在上方|guanyu zaishangfang|about over
zwischen|之间 在之间|zhijian zaizhijian|between
oder|或者 或|huozhe huo|or
denn|因为 由于|yinwei youyu|for because
wenn|如果 当|ruguo dang|if when
ob|是否|shifou|whether
dass|即 表示从句|ji biaoshicongju|that
obwohl|虽然 尽管|suiran jinguan|although
damit|以便 为了|yibian weile|so_that
während|在期间 当时|zaiqijian dangshi|while during
wie lange|多久 多长时间|duojiu duozhangshijian|how_long
wie spät|几点 什么时间|jidian shenmeshijian|what_time
wie oft|多久一次 多常|duojiuyici duochang|how_often
wie viele|多少个|duoshaoge|how_many
woher|从哪里|congnali|where_from
wohin|去哪里 去哪|qunali quna|where_to
welche|哪些 哪个|naxie nage|which
wieso|为什么|weishenme|why
kein|没有一个 没有|meiyouyige meiyou|no
sein|他的 其|tade qi|his
ihr|她的 他们的|tade tamende|her their
unser|我们的|womende|our
euer|你们的|nimende|your_plural
Ihr|您的|ninde|your_formal
das|这 那|zhe na|this that
dieser|这个|zhege|this
rot|红色 红|hongse hong|red
blau|蓝色 蓝|lanse lan|blue
grün|绿色 绿|lvse lv|green
gelb|黄色 黄|huangse huang|yellow
weiß|白色 白|baise bai|white
schwarz|黑色 黑|heise hei|black
grau|灰色 灰|huise hui|grey gray
braun|棕色 棕|zongse zong|brown
rosa|粉红色 粉色|fenhongse fense|pink
richtig|对的 正确|duide zhengque|correct right
falsch|错误的 错误 错|cuowude cuowu cuo|wrong incorrect
fertig|完成了 好了 结束了|wanchengle haole jieshule|finished ready
bereit|准备好 就绪|zhunbeihao jiuxu|ready
kaputt|坏了 损坏|huaile sunhuai|broken
geschlossen|关着 关闭了|guanzhe guanbile|closed
geöffnet|开着 营业中|kaizhe yingyezhong|opened
besetzt|占用 占线|zhanyong zhanxian|occupied
möglich|可能的|kenengde|possible
unmöglich|不可能|bukeneng|impossible
kostenlos|免费 免费的|mianfei mianfeide|free_of_charge
kostenpflichtig|收费|shoufei|paid
einverstanden|同意 赞成|tongyi zancheng|agreed
prima|棒 太好了|bang taihaole|great
super|超级 太棒了|chaoji taibangle|super awesome
okay|好的 行 可以|haode xing keyi|ok okay
na klar|当然可以 没问题|dangrankeyi meiwenti|sure
Alles klar|明白了 知道了 好的|mingbaile zhidaole haode|got_it all_right
Alles gut|没事 都好|meishi douhao|all_good
Keine Ahnung|不知道 不清楚|buzhidao buqingchu|no_idea
Keine Sorge|别担心 不用担心|biedanxin buyongdanxin|no_worries
Vielen Dank für deine Hilfe|谢谢你的帮助|xiexienidebangzhu|thanks_for_your_help
Danke schön|非常感谢 多谢|feichangganxie duoxie|thank_you_very_much
Gern geschehen|不客气 不用谢|bukeqi buyongxie|you_are_welcome
Wie geht es Ihnen?|您好吗|ninhaoma|how_are_you_formal
Mir geht es gut|我很好 我挺好|wohenhao wotinghao|i_am_fine
Und dir?|你呢|nine|and_you
Was machst du?|你在干嘛 你在做什么|nizaiganma nizaizuoshenme|what_are_you_doing
Wo bist du?|你在哪 你在哪里|nizaina nizainali|where_are_you
Woher kommst du?|你来自哪里|nilaizinali|where_are_you_from
Wie heißt du?|你叫什么 你叫什么名字|nijiaoshenme nijiaoshenmemingzi|what_is_your_name
Ich heiße|我叫|wojiao|my_name_is
Ich komme aus China|我来自中国|wolaizizhongguo|i_am_from_china
Ich lerne Deutsch|我在学德语 我学德语|wozaixuedeyu woxuedeyu|i_am_learning_german
Ich verstehe nicht|我不懂 我没听懂|wobudong womeitingdong|i_do_not_understand
Wie bitte?|什么 请再说一遍|shenme qingzaishuoyibian|pardon
Noch einmal, bitte|请重复一遍 请再说一次|qingchongfuyibian qingzaishuoyici|once_more_please
Langsamer, bitte|请说慢一点 慢一点请|qingshuomanyidian manyidianqing|slower_please
Was bedeutet das?|这是什么意思|zheshishenmeyisi|what_does_that_mean
Wie sagt man das auf Deutsch?|这个用德语怎么说|zhegeyongdeyuzenmeshuo|how_do_you_say_this_in_german
Kannst du mir helfen?|你能帮我吗 能帮我吗|ninengbangwoma nengbangwoma|can_you_help_me
Können Sie mir helfen?|您能帮我吗|ninnengbangwoma|could_you_help_me
Ich brauche Hilfe|我需要帮助|woxuyaobangzhu|i_need_help
Ich bin unterwegs|我在路上 已经出发了|wozailushang yijingchufale|on_my_way
Ich bin gleich da|我马上到 快到了|womashangdao kuaidaole|i_am_almost_there i_will_be_there_soon
Ich bin da|我到了 到了|wodaole daole|i_am_here
Ich komme später|我晚点来 我晚点到|wowandianlai wowandiandao|i_will_come_later
Ich bin zu Hause|我在家|wozaijia|i_am_at_home
Ich habe jetzt Zeit|我现在有空|woxianzaiyoukong|i_am_free_now
Ich habe keine Zeit|我没时间 我没有时间|womeishijian womeiyoushijian|i_have_no_time
Hast du Zeit?|你有空吗 有时间吗|niyoukongma youshijianma|do_you_have_time
Wann treffen wir uns?|我们什么时候见面|womenshenmeshihoujianmian|when_shall_we_meet
Bis gleich|一会儿见 待会见|yihuierjian yihuirjian daihuijian|see_you_soon
Bis bald|回头见 再会|huitoujian zaihui|see_you_soon
Bis heute Abend|今晚见|jinwanjian|see_you_tonight
Mach's gut|保重|baozhong|take_care
Pass auf dich auf|照顾好自己 注意安全|zhaoguhaoziji zhuyianquan|take_care_of_yourself
Schönes Wochenende|周末愉快|zhoumoyukuai|have_a_nice_weekend
Schönen Tag noch|祝你今天愉快|zhunijintianyukuai|have_a_nice_day
Viel Spaß|玩得开心 玩得愉快|wandekaixin wandeyukuai|have_fun
Viel Erfolg|祝你成功|zhunichenggong|good_luck
Gute Besserung|早日康复|zaorikangfu|get_well_soon
Guten Appetit|用餐愉快 请慢用|yongcanyukuai qingmanyong|enjoy_your_meal
Gute Reise|旅途愉快 一路顺风|lvtuyukuai yilushunfeng|have_a_good_trip
Alles Gute zum Geburtstag|生日快乐|shengrikuaile|happy_birthday
Frohes neues Jahr|新年快乐|xinniankuaile|happy_new_year
Frohe Weihnachten|圣诞快乐|shengdankuaile|merry_christmas
Herzlichen Glückwunsch|恭喜 祝贺|gongxi zhuhe|congratulations
Ich weiß nicht|我不知道|wobuzhidao|i_dont_know
Ich auch|我也是|woyeshi|me_too
Ich auch nicht|我也不|woyebu|me_neither
Ich glaube schon|我觉得是|wojuedeshi|i_think_so
Das stimmt|是的 没错 确实|shide meicuo queshi|thats_right
Das klingt gut|听起来不错|tingqilaibucuo|sounds_good
Das gefällt mir|我喜欢这个|woxihuanzhege|i_like_that
Ich vermisse dich|我想你 我想念你|woxiangni woxiangnianni|i_miss_you
Einen Moment, bitte|请稍等 稍等一下|qingshaodeng shaodengyixia|one_moment_please
Die Rechnung, bitte|请结账 买单|qingjiezhang maidan|the_bill_please
Wie viel kostet das?|这个多少钱 多少钱|zhegeduoshaoqian duoshaoqian|how_much_is_it how_much_is_this
Wo ist die Toilette?|厕所在哪里|cesuozainali|where_is_the_restroom
zum Mitnehmen|打包 带走|dabao daizou|takeaway
hier essen|在这里吃 堂食|zaizhelichi tangshi|eat_here
null|零|ling|zero
eins|一|yi|one
zwei|二 两|er liang|two
drei|三|san|three
vier|四|si|four
fünf|五|wu|five
sechs|六|liu|six
sieben|七|qi|seven
acht|八|ba|eight
neun|九|jiu|nine
zehn|十|shi|ten
elf|十一|shiyi|eleven
zwölf|十二|shier|twelve
dreizehn|十三|shisan|thirteen
vierzehn|十四|shisi|fourteen
fünfzehn|十五|shiwu|fifteen
sechzehn|十六|shiliu|sixteen
siebzehn|十七|shiqi|seventeen
achtzehn|十八|shiba|eighteen
neunzehn|十九|shijiu|nineteen
zwanzig|二十|ershi|twenty
dreißig|三十|sanshi|thirty
vierzig|四十|sishi|forty
fünfzig|五十|wushi|fifty
sechzig|六十|liushi|sixty
siebzig|七十|qishi|seventy
achtzig|八十|bashi|eighty
neunzig|九十|jiushi|ninety
hundert|一百 百|yibai bai|hundred
tausend|一千 千|yiqian qian|thousand
Januar|一月|yiyue|january
Februar|二月|eryue|february
März|三月|sanyue|march
April|四月|siyue|april
Mai|五月|wuyue|may
Juni|六月|liuyue|june
Juli|七月|qiyue|july
August|八月|bayue|august
September|九月|jiuyue|september
Oktober|十月|shiyue|october
November|十一月|shiyiyue|november
Dezember|十二月|shieryue|december
Europa|欧洲|ouzhou|europe
Österreich|奥地利|aodili|austria
die Schweiz|瑞士|ruishi|switzerland
Frankreich|法国|faguo|france
Japan|日本|riben|japan
Italien|意大利|yidali|italy
Spanien|西班牙|xibanya|spain
die USA|美国|meiguo|usa america
Großbritannien|英国|yingguo|britain uk
Hamburg|汉堡市|hanbaoshi|hamburg
Frankfurt|法兰克福|falankefu|frankfurt
Köln|科隆|kelong|cologne
Düsseldorf|杜塞尔多夫|dusaierduofu|dusseldorf
Stuttgart|斯图加特|situjiate|stuttgart
Leipzig|莱比锡|laibixi|leipzig
Dresden|德累斯顿|deleisidun|dresden
Wien|维也纳|weiyena|vienna
Zürich|苏黎世|sulishi|zurich
Paris|巴黎|bali|paris
London|伦敦|lundun|london
Peking|北京|beijing|beijing
Shanghai|上海|shanghai|shanghai
Tokio|东京|dongjing|tokyo
Japanisch|日语 日文|riyu riwen|japanese
Französisch|法语 法文|fayu fawen|french
Spanisch|西班牙语|xibanyayu|spanish
Koreanisch|韩语|hanyu|korean
WeChat|微信|weixin|wechat
künstliche Intelligenz|人工智能|rengongzhineng|artificial_intelligence ai
soziale Medien|社交媒体|shejiaomeiti|social_media
das erste Mal|第一次|diyici|first_time
auf jeden Fall|无论如何 肯定 一定|wulunruhe kending yiding|definitely
es regnet|下雨 下雨了|xiayu xiayule|it_is_raining
es schneit|下雪 下雪了|xiaxue xiaxuele|it_is_snowing
es gibt|有 存在|you cunzai|there_is there_are
Wie spät ist es?|现在几点 现在几点了|xianzaijidian xianzaijidianle|what_time_is_it
Ich habe Hunger|我饿了 我很饿|woele wohene|i_am_hungry
erkältet|感冒了 感冒|ganmaole ganmao|sick_with_a_cold
zu spät|太迟 迟到|taichi chidao|too_late
Kopfschmerzen|头疼 头痛|touteng toutong|headache headaches
Ich habe Durst|我渴了 我很渴|wokele wohenke|i_am_thirsty
Ich bin müde|我累了 我困了|woleile wokunle|i_am_tired
Ich bin krank|我病了|wobingle|i_am_sick
Ich bin beschäftigt|我在忙 我很忙|wozaimang wohenmang|i_am_busy
Ich melde mich später|我晚点联系你|wowandianlianxini|i_will_get_back_to_you
Ruf mich bitte an|请给我打电话 打给我|qinggeiwodadianhua dageiwo|please_call_me
Schreib mir|给我发消息 给我写信|geiwofaxiaoxi geiwoxiexin|text_me
Wie weit ist es?|有多远|youduoyuan|how_far_is_it
um wie viel Uhr|几点钟|jidianzhong|at_what_time
an der nächsten Haltestelle|在下一站|zaixiayizhan|at_the_next_stop
schon wieder|又来了 又一次|youlaile youyici|yet_again
der|阳性一格，阴性二或三格，复数二格 阳性定冠词|yangxingdingguanci|masculine_definite_article
die|阴性或复数的一、四格 阴性定冠词|yinxingdingguanci|feminine_definite_article
das|中性一格或四格 中性定冠词|zhongxingdingguanci|neuter_definite_article
den|阳性四格或复数三格 阳性四格|yangxingsige|masculine_accusative
dem|阳性或中性三格 定冠词三格|dingguancisange|masculine_dative
des|阳性或中性二格 定冠词二格|dingguancierge|masculine_genitive
ein|阳性一格，中性一或四格 不定冠词|budingguanci|indefinite_article
eine|阴性一格或四格 阴性不定冠词|yinxingbudingguanci|feminine_indefinite_article
einen|阳性四格 不定冠词四格|budingguancisige|indefinite_accusative
einem|阳性或中性三格 不定冠词三格|budingguancisange|indefinite_dative
einer|阴性二格或三格 阴性三格|yinxingsange|feminine_dative
eines|阳性或中性二格 不定冠词二格|budingguancierge|indefinite_genitive
im|in_dem，三格 在里面|zailimian|in_the_dative
ins|in_das，四格 进入里面|jinrulimian|into_the
am|an_dem，三格 在旁边|zaipangbian|at_the
ans|an_das，四格 到旁边|daopangbian|to_the_edge
zum|zu_dem，三格 去到|qudao|to_the_masculine
zur|zu_der，三格 去往|quwang|to_the_feminine
beim|bei_dem，三格 在那儿|zainar zainaer|by_the
vom|von_dem，三格 从那儿|congnaer|from_the
aufs|auf_das，四格 到上面|daoshangmian|onto_the
so|这样 如此|zheyang ruci|like_this
erst|才 刚刚才|cai ganggangcai|not_until
übrigens|顺便说一下 对了|shunbianshuoyixia duile|by_the_way
außerdem|此外 而且|ciwai erqie|besides in_addition
zurück|往回 回去|wanghui huiqu|back
Schweden|瑞典|ruidian|Sweden
Australien|澳大利亚 澳洲|aodaliya aozhou|Australia
die Türkei|土耳其|tuerqi|Turkey
die Niederlande|荷兰|helan|Netherlands
die Ukraine|乌克兰|wukelan|Ukraine
Könnten Sie mir bitte helfen?|能帮我一下吗|nengbangwoyixiama|could_you_help_me
Ich komme etwas später|我会晚点到|wohuiwandiandao|i_will_be_late
Passt es dir morgen?|你明天方便吗|nimingtianfangbianma|does_tomorrow_work
Vielen Dank im Voraus|提前感谢 先谢谢了|tiqianganxie xianxiexiele|thanks_in_advance
Mit freundlichen Grüßen|此致敬礼 邮件落款|cizhijingli youjianluokuan|kind_regards
Viele Grüße|祝好|zhuhao|best_regards
`

const unpack = str => str.split(' ').map(s => s.replaceAll('_', ' '))
const entries = []
for (const [pos, table] of Object.entries({n:nouns, v:verbs, a:adjectives, p:pronouns, x:expressions})) {
  for (const line of table.trim().split('\n')) {
    const fields = line.split('|'), [zh, py, en] = fields.splice(-3).map(unpack)
    const [word, spec, plural] = fields
    entries.push({ id:pos + ':' + word + ':' + zh[0], pos, word, zh, py, en,
      gender:pos === 'n' ? spec : '', plural:plural && plural !== '-' ? plural : '',
      forms:!plural && spec ? unpack(spec) : [] })
  }
}
// One authored example supplies the definition card and a gap for recall.
// The fixed expression is the learning identity. Never store a user's phrase.
const chunks = `
eine Frage stellen|提出问题|tichuwenti|ask_a_question|问 提问 wen tiwen ask|Darf ich Ihnen eine Frage stellen?|我可以问您一个问题吗？|fragen
einen Termin vereinbaren|约定时间|yuedingshijian|make_an_appointment|预约 约 约定 商定 yuyue yue yueding shangding make book arrange|Ich möchte einen Termin beim Arzt vereinbaren.|我想预约看医生。|ausmachen abmachen machen buchen
einen Termin verschieben|更改预约|genggaiyuyue|reschedule_an_appointment|改期 推迟 gaiqi tuichi reschedule postpone|Können wir den Termin auf Freitag verschieben?|我们能把预约改到周五吗？|verlegen
einen Termin absagen|取消预约|quxiaoyuyue|cancel_an_appointment|取消 quxiao cancel|Ich muss meinen Termin leider absagen.|很遗憾，我得取消预约。|stornieren
eine Pause machen|休息一下|xiuxiyixia|take_a_break|做 休息 暂停 zuo xiuxi zanting take make|Wollen wir kurz eine Pause machen?|我们要不要休息一下？|einlegen
eine Entscheidung treffen|做出决定|zuochujueding|make_a_decision|做 做出 作 决定 zuo zuochu jueding make take decide|Wir müssen heute eine Entscheidung treffen.|我们今天得做出决定。|fällen
einen Kurs besuchen|上课学习|shangkexuexi|take_a_course|参加 上 学 canjia shang xue attend take join|Ich möchte im Sommer einen Kurs besuchen.|我想在夏天上门课。|belegen machen
Hausaufgaben machen|做作业|zuozuoye|do_homework|做 写 zuo xie do|Nach der Schule muss ich Hausaufgaben machen.|放学后我得做作业。|erledigen
die Rechnung bezahlen|支付账单|zhifuzhangdan|pay_the_bill|付钱 付 付款 支付 fuqian fu fukuan zhifu pay|Kann ich die Rechnung mit Karte bezahlen?|我能刷卡付账吗？|zahlen begleichen
ein Formular ausfüllen|填写表格|tianxiebiaoge|fill_in_a_form|填写 填表 填 tianxie tianbiao tian fill|Wo kann ich das Formular ausfüllen?|我可以在哪里填表？|
ein Foto machen|拍照|paizhao|take_a_photo|拍 拍照 做 pai paizhao zuo take make|Darf ich hier ein Foto machen?|我能在这里拍照吗？|aufnehmen schießen
einen Fehler machen|犯错|fancuo|make_a_mistake|犯 做 fan zuo make|Man kann immer einen Fehler machen.|谁都可能犯错。|begehen
einen Vorschlag machen|提出建议|tichujianyi|make_a_suggestion|提 提出 做 ti tichu zuo make|Darf ich einen Vorschlag machen?|我能提个建议吗？|unterbreiten
Sport treiben|做运动|zuoyundong|do_sport|做 进行 从事 zuo jinxing congshi do play|Ich will wieder mehr Sport treiben.|我想重新多做些运动。|machen
Geld abheben|取现金|quxianjin|withdraw_cash|取 取款 取钱 qu qukuan quqian withdraw|Wo kann ich hier Geld abheben?|这附近哪里能取钱？|holen
einen Tisch reservieren|预订餐位|yudingcanwei|reserve_a_table|订 预订 订位 预约 ding yuding dingwei yuyue book reserve|Ich möchte einen Tisch für zwei reservieren.|我想订一个两人位。|bestellen buchen
ein Visum beantragen|申请签证|shenqingqianzheng|apply_for_a_visa|申请 办 办理 shenqing ban banli apply|Muss ich vorher ein Visum beantragen?|我得事先申请签证吗？|holen
einen Vertrag unterschreiben|签合同|qianhetong|sign_a_contract|签 签字 签名 qian qianzi qianming sign|Wann kann ich den Vertrag unterschreiben?|我什么时候能签合同？|unterzeichnen abschließen
eine Aufgabe lösen|解题|jieti|solve_a_problem|做 解 解决 zuo jie jiejue solve|Wir können die Aufgabe gemeinsam lösen.|我们可以一起解这道题。|bearbeiten machen erledigen
eine Fahrkarte kaufen|买车票|maichepiao|buy_a_ticket|买 购买 mai goumai buy|Wo kann ich eine Fahrkarte kaufen?|我在哪里能买车票？|lösen buchen
eine Wohnung suchen|找房|zhaofang|look_for_a_flat|找 寻找 zhao xunzhao search find|Wir müssen eine neue Wohnung suchen.|我们得找一套新公寓。|finden
eine E-Mail schreiben|写邮件|xieyoujian|write_an_email|写 发 xie fa write|Ich muss noch eine E-Mail schreiben.|我还得写封邮件。|verfassen schicken senden
ein Zimmer buchen|预订房间|yudingfangjian|book_a_room|订 预订 预定 ding yuding reserve book|Ich möchte ein Zimmer für zwei Nächte buchen.|我想订两晚的房间。|reservieren
einen Platz reservieren|预订座位|yudingzuowei|reserve_a_seat|预订 订位 订 yuding dingwei ding reserve book|Möchten Sie einen Platz reservieren?|您想预订座位吗？|buchen
`
for(const line of chunks.trim().split('\n')){
  const [word,meaning,py,en,cues,example,zh,also]=line.split('|')
  const [noun,verb]=word.split(' ').slice(-2)
  const chunk={noun,verb,cues:cues.split(' '),example,zh,also:also?also.split(' '):[]}
  entries.push({id:'x:'+word+':'+meaning,pos:'x',word,zh:[meaning],py:[py],en:unpack(en),
    gender:'',plural:'',forms:[],chunk})
}
globalThis.Wortspur = { entries }
})()
