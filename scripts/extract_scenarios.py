#!/usr/bin/env python3
"""
Extract authentic 5-scenario Monarch / City / Starting Generals data
directly from official Sango2.PAK (TIMES1.INI ~ TIMES5.INI) into data/Scenarios.json.
"""
import json
from pathlib import Path

PAK_PATH = Path(r"C:\Program Files (x86)\Steam\steamapps\common\Sango2\Sango2.PAK")
ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
OUT_PATH = DATA_DIR / "Scenarios.json"

SCENARIO_META = [
    (1, "黄巾之乱", 184, "东汉末年苍天已死，张角率黄巾起义席卷中原，群雄初露锋芒。"),
    (2, "讨伐董卓", 190, "董卓乱政火烧洛阳，十八路诸侯会盟讨贼，曹操刘备孙坚崭露头角。"),
    (3, "群雄割据", 194, "中原大乱群雄并起，曹操袁绍争霸北方，孙策孙权奠基江东。"),
    (4, "赤壁之战", 208, "曹操挥师南下饮马长江，孙刘联军火烧赤壁，天下三分之势已成。"),
    (5, "三国鼎立", 220, "魏蜀吴三足鼎立，曹丕称帝、刘备入川、孙权据吴，名将辈出决战中原。"),
]

# Complete Traditional -> Simplified table for Sango2 city / monarch / general names
T2S = str.maketrans({
    "喬": "乔", "孫": "孙", "瓚": "瓒", "欽": "钦", "鴦": "鸯", "醜": "丑",
    "儉": "俭", "渾": "浑", "頎": "颀", "濬": "浚", "雙": "双", "師": "师",
    "賢": "贤", "寧": "宁", "豐": "丰", "疇": "畴", "寵": "宠", "長": "长",
    "異": "异", "雋": "隽", "綱": "纲", "輿": "舆", "顏": "颜", "進": "进",
    "儀": "仪", "嬰": "婴", "幹": "干", "興": "兴", "鳳": "凤", "韋": "韦",
    "習": "习", "統": "统", "備": "备", "曄": "晔", "禪": "禅", "義": "义",
    "曠": "旷", "範": "范", "蘭": "兰", "倉": "仓", "魴": "鲂", "淵": "渊",
    "維": "维", "堅": "坚", "權": "权", "禮": "礼", "靜": "静", "優": "优",
    "獲": "获", "達": "达", "憲": "宪", "勳": "勋", "衛": "卫", "寶": "宝",
    "橫": "横", "濟": "济", "紘": "纮", "紹": "绍", "繡": "绣", "遼": "辽",
    "飛": "飞", "榮": "荣", "質": "质", "純": "纯", "嚴": "严", "肅": "肃",
    "鵬": "鹏", "遠": "远", "懷": "怀", "國": "国", "訶": "诃", "鵠": "鹄",
    "瓊": "琼", "誌": "志", "銀": "银", "輅": "辂", "兒": "儿", "襲": "袭",
    "術": "术", "將": "将", "誕": "诞", "蟬": "蝉", "褘": "祎", "雲": "云",
    "廣": "广", "評": "评", "結": "结", "會": "会", "澤": "泽", "凱": "凯",
    "績": "绩", "遜": "逊", "宮": "宫", "矯": "矫", "謙": "谦", "銅": "铜",
    "當": "当", "騰": "腾", "謖": "谡", "鐵": "铁", "覽": "览", "順": "顺",
    "續": "续", "蓋": "盖", "諸": "诸", "劉": "刘", "關": "关", "張": "张",
    "馬": "马", "黃": "黄", "趙": "赵", "陸": "陆", "陳": "陈", "賈": "贾",
    "許": "许", "蔣": "蒋", "韓": "韩", "楊": "杨", "吳": "吴", "呂": "吕",
    "龔": "龚", "鄧": "邓", "車": "车", "鄒": "邹", "鍾": "钟", "閻": "阎",
    "闞": "阚", "環": "环", "帶": "带", "華": "华", "馮": "冯", "徹": "彻",
    "滿": "满", "審": "审", "樂": "乐", "盧": "卢", "簡": "简", "龐": "庞",
    "鷺": "鹭", "靈": "灵", "譚": "谭", "來": "来", "溫": "温", "魯": "鲁",
    "闓": "闿", "紀": "纪", "圖": "图", "費": "费", "軻": "轲", "鋒": "锋",
    "詡": "诩", "駱": "骆", "鮑": "鲍", "綜": "综", "譙": "谯", "禰": "祢",
    "蘇": "苏", "顧": "顾", "禇": "褚",
    # Cities & Geography
    "縣": "县", "晉": "晋", "鄴": "邺", "陽": "阳", "農": "农", "涼": "凉",
    "壽": "寿", "業": "业", "廬": "庐", "漢": "汉", "橋": "桥", "壺": "壶",
    "關": "关", "會": "会", "稽": "稽", "豫": "豫", "嶺": "岭", "桂": "桂",
    "長": "长", "沙": "沙", "烏": "乌", "林": "林", "當": "当", "塗": "涂",
    "歷": "历", "陵": "陵", "鄴": "邺", "陳": "陈", "留": "留", "許": "许",
    "昌": "昌", "宛": "宛", "譙": "谯", "沛": "沛", "徐": "徐", "州": "州",
    "廣": "广", "陵": "陵", "建": "建", "吳": "吴", "江": "江", "夏": "夏",
    "襄": "襄", "荊": "荆", "新": "新", "野": "野", "上": "上", "庸": "庸",
    "永": "永", "安": "安", "成": "成", "都": "都", "梓": "梓", "潼": "潼",
    "劍": "剑", "閣": "阁", "天": "天", "水": "水", "西": "西", "安": "安",
    "定": "定", "武": "武", "威": "威", "弘": "弘", "洛": "洛", "長": "长",
    "東": "东", "萊": "莱", "北": "北", "海": "海", "平": "平", "原": "原",
    "南": "南", "皮": "皮", "代": "代", "襄": "襄", "平": "平", "雲": "云",
    "南": "南", "建": "建", "寧": "宁", "交": "交", "趾": "趾", "鬱": "郁",
    "林": "林", "合": "合", "浦": "浦", "柴": "柴", "桑": "桑", "廬": "庐",
    "江": "江", "零": "零", "武": "武", "陵": "陵", "漢": "汉", "中": "中",
    "下": "下", "邳": "邳", "小": "小", "沛": "沛", "濮": "濮", "陽": "阳",
    "虎": "虎", "牢": "牢", "潼": "潼", "關": "关", "函": "函", "谷": "谷",
    "濡": "濡", "須": "须", "白": "白", "馬": "马", "官": "官", "渡": "渡",
    "烏": "乌", "巢": "巢", "赤": "赤", "壁": "壁", "街": "街", "亭": "亭",
    "五": "五", "丈": "丈", "原": "原", "定": "定", "軍": "军", "山": "山",
    "夷": "夷", "陵": "陵", "麥": "麦", "城": "城", "樊": "樊", "城": "城",
    "博": "博", "望": "望", "坡": "坡", "華": "华", "容": "容", "道": "道",
    "葭": "葭", "萌": "萌", "關": "关", "涪": "涪", "水": "水", "綿": "绵",
    "竹": "竹", "落": "落", "鳳": "凤", "坡": "坡", "陽": "阳", "平": "平",
    "關": "关", "陳": "陈", "倉": "仓", "斜": "斜", "谷": "谷", "祁": "祁",
    "山": "山", "渭": "渭", "水": "水", "樂": "乐", "安": "安", "鉅": "巨",
    "鹿": "鹿", "壺": "壶", "關": "关", "延": "延", "津": "津", "界": "界",
    "橋": "桥", "易": "易", "京": "京", "盧": "卢", "龍": "龙", "薊": "蓟",
    "臨": "临", "淄": "淄", "琅": "琅", "琊": "琊", "莒": "莒", "城": "城",
    "壽": "寿", "春": "春", "合": "合", "肥": "肥", "皖": "皖", "城": "城",
    "濡": "濡", "須": "须", "曲": "曲", "阿": "阿", "秣": "秣", "陵": "陵",
    "丹": "丹", "陽": "阳", "烏": "乌", "程": "程", "會": "会", "稽": "稽",
    "建": "建", "安": "安", "番": "番", "禺": "禺", "南": "南", "海": "海",
    "蒼": "苍", "梧": "梧", "桂": "桂", "陽": "阳", "長": "长", "沙": "沙",
    "江": "江", "陵": "陵", "公": "公", "安": "安", "巴": "巴", "東": "东",
    "江": "江", "州": "州", "犍": "犍", "為": "为", "越": "越", "巂": "嶲",
    "永": "永", "昌": "昌", "牂": "牂", "牁": "牁", "陰": "阴", "平": "平",
    "武": "武", "都": "都", "金": "金", "城": "城", "西": "西", "涼": "凉",
    "張": "张", "掖": "掖", "酒": "酒", "泉": "泉", "敦": "敦", "煌": "煌",
    "朔": "朔", "方": "方", "五": "五", "原": "原", "雁": "雁", "門": "门",
    "雲": "云", "中": "中", "並": "并", "州": "州", "太": "太", "原": "原",
    "上": "上", "黨": "党", "河": "河", "內": "内", "河": "河", "東": "东",
    "關": "关", "魯": "鲁", "盜": "盗", "賊": "贼", "鋒": "锋",
    "闞": "阚", "鄴": "邺", "廬": "庐", "壽": "寿", "晉": "晋", "陽": "阳",
    "樂": "乐", "陵": "陵", "陳": "陈", "許": "许", "漢": "汉", "陰": "阴",
    "關": "关", "縣": "县", "涼": "凉", "業": "业", "會": "会", "嶺": "岭",
    "黨": "党", "內": "内", "東": "东", "長": "长", "廣": "广", "寧": "宁",
    "鉅": "巨", "麥": "麦", "綿": "绵", "臨": "临", "蒼": "苍", "鬱": "郁",
    "為": "为", "烏": "乌", "馬": "马", "軍": "军", "鳳": "凤", "劍": "剑",
    "閣": "阁", "橋": "桥", "壺": "壶", "須": "须", "農": "农", "塗": "涂",
    "歷": "历", "張": "张", "黃": "黄", "趙": "赵", "劉": "刘", "孫": "孙",
    "雙": "双", "鐵": "铁", "銅": "铜", "槍": "枪", "刀": "刀", "劍": "剑",
    "騮": "骝", "驄": "骢", "驃": "骠", "騅": "骓", "驊": "骅", "驪": "骊",
    "騏": "骐", "驥": "骥", "紅": "红", "白": "白", "黑": "黑", "青": "青",
    "赤": "赤", "紫": "紫", "金": "金", "銀": "银", "龍": "龙", "虎": "虎",
    "豹": "豹", "狼": "狼", "鶴": "鹤", "爪": "爪", "飛": "飞", "電": "电",
    "絕": "绝", "影": "影", "的": "的", "盧": "卢", "兔": "兔", "鬃": "鬃",
    "汗": "汗", "血": "血", "寶": "宝", "戰": "战", "駿": "骏", "駒": "驹",
    "獸": "兽", "鋼": "钢", "戟": "戟", "斧": "斧", "鉞": "钺", "錘": "锤",
    "鎚": "锤", "鞭": "鞭", "鐧": "锏", "鉤": "钩", "叉": "叉", "矛": "矛",
    "槊": "槊", "弓": "弓", "弩": "弩", "扇": "扇", "羽": "羽", "環": "环",
    "鏈": "链", "鏢": "镖", "輪": "轮", "棍": "棍", "棒": "棒", "杖": "杖",
    "鉞": "钺", "鎩": "铩", "鋸": "锯", "齒": "齿", "偃": "偃", "月": "月",
    "丈": "丈", "八": "八", "蛇": "蛇", "方": "方", "天": "天", "畫": "画",
    "倚": "倚", "青": "青", "釭": "釭", "雌": "雌", "雄": "雄", "雙": "双",
    "股": "股", "七": "七", "星": "星", "莫": "莫", "邪": "邪", "干": "干",
    "將": "将", "龍": "龙", "淵": "渊", "太": "太", "阿": "阿", "古": "古",
    "錠": "锭", "斬": "斩", "馬": "马", "開": "开", "山": "山", "兩": "两",
    "刃": "刃", "三": "三", "尖": "尖", "鳳": "凤", "嘴": "嘴", "梨": "梨",
    "花": "花", "眉": "眉", "尖": "尖", "點": "点", "鋼": "钢", "鐵": "铁",
    "脊": "脊", "蒺": "蒺", "藜": "藜", "骨": "骨", "朵": "朵", "狼": "狼",
    "牙": "牙", "九": "九", "環": "环", "鬼": "鬼", "頭": "头", "大": "大",
    "砍": "砍", "朴": "朴", "短": "短", "長": "长", "直": "直", "寬": "宽",
    "厚": "厚", "背": "背", "紫": "紫", "金": "金", "鳳": "凤", "凰": "凰",
    "萬": "万", "勝": "胜", "丈": "丈", "八": "八", "點": "点", "鋼": "钢",
    "鉤": "钩", "鎌": "镰", "鑌": "镔", "鏜": "镗", "鋮": "铖",
})


def simp(text: str) -> str:
    return text.translate(T2S).strip()


def load_general_id_map() -> dict[str, int]:
    raw = json.loads((DATA_DIR / "Generals.json").read_text(encoding="utf-8-sig"))
    mapping: dict[str, int] = {}
    for g in raw:
        seq = int(g["Sequence"])
        name_trad = g["Name"].strip()
        name_simp = simp(name_trad)
        mapping[name_trad] = seq
        mapping[name_simp] = seq
    return mapping


def parse_scenario_block(text: str, gen_id_map: dict[str, int]) -> list[dict]:
    kings_order: list[dict] = []
    cities_by_name: dict[str, dict] = {}
    king_cities: dict[str, list[str]] = {}
    king_generals: dict[str, list[dict]] = {}

    cur_sec = None
    cur_kv: dict[str, str] = {}

    def flush():
        if not cur_sec:
            return
        if cur_sec.startswith("KING"):
            name_raw = cur_kv.get("NAME", "").strip()
            sel = int(cur_kv.get("SELECT", "0").split(";")[0].strip() or "0")
            flag_num = int(cur_kv.get("FLAGNUM", "0").split(";")[0].strip() or "0")
            if name_raw:
                name_s = simp(name_raw)
                kings_order.append({
                    "section": cur_sec,
                    "name": name_s,
                    "traditionalName": name_raw,
                    "playable": sel > 0 and name_s != "盗贼",
                    "flagNum": flag_num,
                })
                king_cities.setdefault(name_raw, [])
                king_generals.setdefault(name_raw, [])
        elif cur_sec.startswith("CITY"):
            cname_raw = cur_kv.get("NAME", "").strip()
            kname_raw = cur_kv.get("KING", "").strip()
            if cname_raw:
                cname_s = simp(cname_raw)
                cities_by_name[cname_raw] = {
                    "name": cname_s,
                    "kingRaw": kname_raw,
                }
                if kname_raw:
                    king_cities.setdefault(kname_raw, []).append(cname_s)
        elif cur_sec == "GENERAL":
            seq_str = cur_kv.get("SEQUENCE", "").strip()
            gname_raw = cur_kv.get("NAME", "").strip()
            status = cur_kv.get("STATUS", "").strip()
            cname_raw = cur_kv.get("CITY", "").strip()
            if not seq_str or not gname_raw or status != "登":
                return
            city_info = cities_by_name.get(cname_raw)
            if not city_info or not city_info["kingRaw"]:
                return
            gid = int(seq_str)
            if gid <= 0 or gid > 400:
                gid = gen_id_map.get(gname_raw) or gen_id_map.get(simp(gname_raw)) or 0
            if gid <= 0:
                return
            king_generals.setdefault(city_info["kingRaw"], []).append({
                "generalId": gid,
                "city": city_info["name"],
            })

    for raw_line in text.splitlines():
        line = raw_line.split(";")[0].split("//")[0].strip()
        if not line:
            continue
        if line.startswith("[") and line.endswith("]"):
            flush()
            cur_sec = line[1:-1].strip().upper()
            cur_kv = {}
        elif "=" in line:
            k, v = line.split("=", 1)
            cur_kv[k.strip().upper()] = v.strip()
    flush()

    monarchs_out = []
    for k in kings_order:
        if not k["playable"]:
            continue
        k_raw = k["traditionalName"]
        k_name = k["name"]
        cities = king_cities.get(k_raw, [])
        gens = king_generals.get(k_raw, [])
        # Put the monarch themselves first if present in generals
        monarch_gid = gen_id_map.get(k_raw) or gen_id_map.get(k_name)
        seen_ids = set()
        dedup_gens = []
        for entry in gens:
            if entry["generalId"] not in seen_ids:
                seen_ids.add(entry["generalId"])
                dedup_gens.append(entry)
        # Ensure monarch general is always included & placed first
        if monarch_gid and monarch_gid not in seen_ids:
            dedup_gens.insert(0, {"generalId": monarch_gid, "city": cities[0] if cities else ""})
        elif monarch_gid:
            dedup_gens.sort(key=lambda e: (0 if e["generalId"] == monarch_gid else 1, e["generalId"]))

        monarchs_out.append({
            "id": f"{k['section'].lower()}_{k_name}",
            "section": k["section"],
            "name": k_name,
            "monarchGeneralId": monarch_gid,
            "flagNum": k["flagNum"],
            "cities": cities,
            "initialGeneralIds": [e["generalId"] for e in dedup_gens],
            "initialAssignments": dedup_gens,
        })

    return monarchs_out


def main():
    if not PAK_PATH.exists():
        raise FileNotFoundError(f"Sango2.PAK not found at {PAK_PATH}")
    pak = PAK_PATH.read_bytes()
    gen_id_map = load_general_id_map()

    hits = []
    pos = 0
    while True:
        idx = pak.find(b"[KING01]", pos)
        if idx == -1:
            break
        hits.append(idx)
        pos = idx + 8

    if len(hits) != 5:
        raise RuntimeError(f"Expected 5 scenarios in Sango2.PAK, found {len(hits)}")

    scenarios = []
    for i, (sc_id, title, year, desc) in enumerate(SCENARIO_META):
        start = max(0, hits[i] - 600)
        end = hits[i + 1] - 600 if i + 1 < len(hits) else hits[i] + 220000
        text = pak[start:end].decode("big5", errors="ignore")
        monarchs = parse_scenario_block(text, gen_id_map)
        scenarios.append({
            "id": sc_id,
            "name": title,
            "year": year,
            "description": desc,
            "monarchs": monarchs,
        })
        print(f"Scenario {sc_id} {title} ({year}): {len(monarchs)} playable monarchs")
        for m in monarchs[:4]:
            print(f"  - {m['name']} (gid={m['monarchGeneralId']}): {len(m['cities'])} cities, {len(m['initialGeneralIds'])} generals")

    OUT_PATH.write_text(json.dumps(scenarios, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {OUT_PATH} ({OUT_PATH.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
