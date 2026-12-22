#!/usr/bin/env python3
"""Build the HSK test papers in static/data/tests/ from the official sample papers.

    python3 scripts/build_hsk_tests.py --zip <HSK3.0.zip>

Needs ffmpeg, pymupdf and pillow. The zip holds the exam board's sample papers
(PDF, answer key, mp3). The pictures are cut from the PDF and the audio is
re-encoded small; the text below was read from the PDF, the listening scripts
from the recording. Words are `hanzi|pinyin`, split by spaces.
"""
import argparse, io, json, subprocess, tempfile
from pathlib import Path
import zipfile

import pymupdf
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "static/data/tests"


def names(z):
    """Zip entries by their real names (GBK, or Unicode where given)."""
    out = {}
    for i in z.infolist():
        try:
            n = i.filename.encode("cp437").decode("gbk")
        except UnicodeError:  # Python already read the Unicode name
            n = i.filename
        out[n.rsplit("/", 1)[-1]] = i
    return out


def pictures(doc, page, dest, ids, across):
    """Each picture of a page, in reading order (`across` in a row), saved under `ids`."""
    p = doc[page]
    boxes = [pymupdf.Rect(b["bbox"]) for b in p.get_image_info()]
    boxes.sort(key=lambda r: r.y0 + r.y1)
    boxes = [r for i in range(0, len(boxes), across) for r in sorted(boxes[i : i + across], key=lambda r: r.x0)]
    assert len(boxes) == len(ids), (page, len(boxes), len(ids))
    for r, name in zip(boxes, ids):
        px = p.get_pixmap(clip=r, dpi=260)
        im = Image.frombytes("RGB", (px.width, px.height), px.samples)
        im.thumbnail((360, 360))
        im.save(dest / f"{name}.webp", quality=82)


def pics(prefix, letters="ABC"):
    return [{"img": f"{prefix}{x.lower()}"} for x in letters]


def words(*zh):
    return [{"zh": s} for s in zh]


def q(n, answer, options=None, **more):
    return {"n": n, "answer": answer, **({"options": options} if options else {}), **more}


HSK1 = {
    "id": "hsk1-sample",
    "level": "1",
    "title": "HSK 1 sample paper",
    "audio": "audio.mp3",
    # start: where the exam's recording begins to speak
    "sections": [
        {"title": "Listening", "audio": [28, 774.4], "spare": 180},
        {"title": "Reading", "minutes": 20},
    ],
    "parts": [
        {
            "section": 0, "kind": "choice", "ask": "Listen and pick the picture.",
            "example": q(0, "C", pics("1-0"), script=["三|sān 个|gè 苹果|píngguǒ"]),
            "questions": [
                q(1, "C", pics("1-1"), at=[99.2, 106.2], script=["坐|zuò 飞机|fēijī"]),
                q(2, "A", pics("1-2"), at=[116.0, 122.3], script=["不|bù 想|xiǎng 听|tīng"]),
                q(3, "B", pics("1-3"), at=[132.3, 139.5], script=["在|zài 椅子|yǐzi 上|shang"]),
                q(4, "A", pics("1-4"), at=[149.3, 155.8], script=["一|yì 杯|bēi 茶|chá"]),
                q(5, "C", pics("1-5"), at=[165.7, 172.4], script=["很|hěn 高兴|gāoxìng"]),
            ],
        },
        {
            "section": 0, "kind": "choice", "ask": "Listen to the question and pick the reply.",
            "example": q(0, "C", words("在|zài 学习|xuéxí", "很|hěn 好听|hǎotīng", "非常|fēicháng 热|rè"),
                         script=["今天|jīntiān 天气|tiānqì 怎么样|zěnmeyàng ？"]),
            "questions": [
                q(6, "C", words("星期四|xīngqīsì", "三|sān 块|kuài 钱|qián", "五|wǔ 口|kǒu 人|rén"), at=[221.8, 231.2],
                  script=["你|nǐ 家|jiā 有|yǒu 几|jǐ 口|kǒu 人|rén ？"]),
                q(7, "A", words("前边|qiánbian", "做|zuò 饭|fàn", "不|bú 客气|kèqi"), at=[245.8, 252.3],
                  script=["你|nǐ 坐|zuò 哪儿|nǎr ？"]),
                q(8, "A", words("不|bú 会|huì", "写|xiě 字|zì", "昨天|zuótiān 晚上|wǎnshang"), at=[267.0, 274.7],
                  script=["你|nǐ 会|huì 开车|kāichē 吗|ma ？"]),
                q(9, "B", words("好玩儿|hǎowánr", "玩|wán 电脑|diànnǎo", "上|shàng 大学|dàxué 了|le"), at=[289.3, 297.7],
                  script=["儿子|érzi 在|zài 做|zuò 什么|shénme 呢|ne ？"]),
                q(10, "C", words("汉语|Hànyǔ 课|kè", "男|nán 学生|xuéshēng", "我|wǒ 也|yě 不|bú 认识|rènshi"), at=[312.4, 321.3],
                  script=["这个|zhège 汉字|Hànzì 怎么|zěnme 读|dú ？"]),
            ],
        },
        {
            "section": 0, "kind": "match", "ask": "Listen to the dialogue and pick the picture.",
            "bank": pics("3", "ABCDEF"),
            "example": q(0, "C", script=["你|nǐ 好|hǎo ！", "你|nǐ 好|hǎo ！ 很|hěn 高兴|gāoxìng 认识|rènshi 你|nǐ 。"]),
            "questions": [
                q(11, "E", at=[380.8, 399.0], script=["这|zhè 家|jiā 超市|chāoshì 的|de 东西|dōngxi 很|hěn 便宜|piányi 。", "对|duì ， 东西|dōngxi 也|yě 很|hěn 多|duō 。"]),
                q(12, "F", at=[414.4, 433.9], script=["七|qī 点|diǎn 了|le ， 起床|qǐchuáng 吧|ba ！", "我|wǒ 还|hái 想|xiǎng 睡|shuì 呢|ne ， 我们|wǒmen 今天|jīntiān 不|bú 上课|shàngkè 。"]),
                q(13, "B", at=[448.5, 460.3], script=["你|nǐ 喜欢|xǐhuan 吗|ma ？", "喜欢|xǐhuan ， 谢谢|xièxie ！"]),
                q(14, "D", at=[475.0, 491.1], script=["看|kàn ， 这里|zhèlǐ 有|yǒu 一|yì 只|zhī 猫|māo 。", "我|wǒ 看见|kànjiàn 了|le ， 它|tā 真|zhēn 小|xiǎo 。"]),
                q(15, "A", at=[505.6, 519.4], script=["老师|lǎoshī ， 我|wǒ 有|yǒu 一|yí 个|gè 问题|wèntí 。", "好|hǎo 的|de ， 你|nǐ 请|qǐng 说|shuō 。"]),
            ],
        },
        {
            "section": 0, "kind": "choice", "ask": "Listen to the sentence and the question, then pick the answer.",
            "example": q(0, "A", words("超市|chāoshì", "医院|yīyuàn", "学校|xuéxiào"),
                         script=["下午|xiàwǔ 我|wǒ 去|qù 超市|chāoshì ， 我|wǒ 想|xiǎng 买|mǎi 一些|yìxiē 水果|shuǐguǒ 。", "说话人|shuōhuàrén 下午|xiàwǔ 去|qù 哪里|nǎlǐ ？"]),
            "questions": [
                q(16, "A", words("病|bìng 了|le", "没|méi 来|lái 上学|shàngxué", "不|bù 想|xiǎng 睡觉|shuìjiào"), at=[592.4, 612.9],
                  script=["小|Xiǎo 张|Zhāng 生病|shēngbìng 了|le ， 今天|jīntiān 没|méi 来|lái 公司|gōngsī 。", "小|Xiǎo 张|Zhāng 怎么|zěnme 了|le ？"]),
                q(17, "B", words("卖|mài 车|chē", "打|dǎ 电话|diànhuà", "找|zhǎo 手机|shǒujī"), at=[627.8, 648.8],
                  script=["喂|wéi ， 您|nín 好|hǎo ， 是|shì 王|Wáng 月|Yuè 女士|nǚshì 吗|ma ？", "说话人|shuōhuàrén 正在|zhèngzài 做|zuò 什么|shénme ？"]),
                q(18, "C", words("很|hěn 新|xīn", "太|tài 贵|guì 了|le", "不|bù 好看|hǎokàn"), at=[663.9, 681.8],
                  script=["那|nà 件|jiàn 衣服|yīfu 不|bù 好看|hǎokàn 。", "那|nà 件|jiàn 衣服|yīfu 怎么样|zěnmeyàng ？"]),
                q(19, "A", words("学校|xuéxiào 里边|lǐbian", "医院|yīyuàn 后边|hòubian", "超市|chāoshì 后面|hòumiàn"), at=[696.6, 716.5],
                  script=["那|nà 家|jiā 饺子|jiǎozi 店|diàn 在|zài 学校|xuéxiào 里边|lǐbian 。", "那|nà 家|jiā 店|diàn 在|zài 哪儿|nǎr ？"]),
                q(20, "C", words("一|yí 个|gè 月|yuè", "三|sān 个|gè 月|yuè", "六|liù 个|gè 月|yuè"), at=[731.2, 756.6],
                  script=["哥哥|gēge 去|qù 中国|Zhōngguó 学习|xuéxí 半|bàn 年|nián 了|le ， 我|wǒ 很|hěn 想|xiǎng 他|tā 。", "哥哥|gēge 去|qù 中国|Zhōngguó 几|jǐ 个|gè 月|yuè 了|le ？"]),
            ],
        },
        {
            "section": 1, "kind": "match", "ask": "Pick the picture for each sentence.",
            "bank": pics("5", "ABCDEF"),
            "example": q(0, "E", text=["我|Wǒ 很|hěn 喜欢|xǐhuan 这|zhè 本|běn 书|shū 。"]),
            "questions": [
                q(21, "F", text=["王|Wáng 先生|xiānsheng ， 再见|zàijiàn 。"]),
                q(22, "A", text=["弟弟|Dìdi 很|hěn 爱|ài 唱|chàng 歌|gē 。"]),
                q(23, "D", text=["早饭|Zǎofàn 吃|chī 鸡蛋|jīdàn 和|hé 牛奶|niúnǎi ， 怎么样|zěnmeyàng ？"]),
                q(24, "B", text=["今天|Jīntiān 是|shì 妹妹|mèimei 上|shàng 小学|xiǎoxué 的|de 第一|dì-yī 天|tiān 。"]),
                q(25, "C", text=["早上|Zǎoshang 下|xià 雨|yǔ 了|le ， 有点儿|yǒudiǎnr 冷|lěng 。"]),
            ],
        },
        {
            "section": 1, "kind": "match", "ask": "Pick the reply for each line.",
            "bank": words("2500 元|yuán 。", "坐|Zuò 出租车|chūzūchē 。", "十|Shí 岁|suì 了|le 。", "我|Wǒ 女朋友|nǚpéngyou 。", "没|Méi 关系|guānxi 。", "好|Hǎo 的|de ， 谢谢|xièxie ！"),
            "example": q(0, "F", text=["你|Nǐ 喝|hē 水|shuǐ 吗|ma ？"]),
            "questions": [
                q(26, "D", text=["她|Tā 是|shì 谁|shéi ？"]),
                q(27, "E", text=["对不起|Duìbuqǐ 。"]),
                q(28, "C", text=["你|Nǐ 女儿|nǚ'ér 多|duō 大|dà 了|le ？"]),
                q(29, "B", text=["你|Nǐ 怎么|zěnme 回|huí 学校|xuéxiào ？"]),
                q(30, "A", text=["请问|Qǐngwèn ， 这个|zhège 电视|diànshì 多少|duōshao 钱|qián ？"]),
            ],
        },
        {
            "section": 1, "kind": "match", "ask": "Pick the word for each gap.",
            "bank": words("上午|shàngwǔ", "漂亮|piàoliang", "休息|xiūxi", "叫|jiào", "事|shì", "很|hěn"),
            "example": q(0, "D", text=["你|Nǐ ＿＿ 什么|shénme 名字|míngzi ？"]),
            "questions": [
                q(31, "F", text=["今天|Jīntiān 书店|shūdiàn 里|li 有|yǒu ＿＿ 多|duō 小朋友|xiǎopéngyǒu 。"]),
                q(32, "A", text=["他们|Tāmen ＿＿ 学了|xuéle 中文|Zhōngwén 。"]),
                q(33, "B", text=["我|Wǒ 觉得|juéde 第二|dì-èr 个|gè 杯子|bēizi ＿＿ ， 买|mǎi 那个|nàge 吧|ba 。"]),
                q(34, "C", text=["下课|Xiàkè ， 同学们|tóngxuémen ＿＿ 一下|yíxià 。"]),
                q(35, "E", text=["你|Nǐ 说|shuō 什么|shénme ？ 我|Wǒ 没|méi 听见|tīngjiàn 。", "我|Wǒ 说|shuō ， 我|wǒ 明天|míngtiān 白天|báitiān 有|yǒu ＿＿ ， 不|bù 能|néng 来|lái 了|le 。"], dialogue=True),
            ],
        },
        {
            "section": 1, "kind": "choice", "ask": "Read, then pick the answer.",
            "example": q(0, "A", words("时间|shíjiān", "名字|míngzi", "房间|fángjiān 号|hào"),
                         text=["请问|Qǐngwèn 现在|xiànzài 几|jǐ 点|diǎn 了|le ？"], ask="说话人|Shuōhuàrén 想|xiǎng 知道|zhīdào 什么|shénme ？"),
            "questions": [
                q(36, "B", words("小学生|xiǎoxuéshēng", "他|tā 的|de 家人|jiārén", "他|tā 男朋友|nánpéngyou"),
                  text=["它|Tā 叫|jiào 多多|Duōduo ， 是|shì 我|wǒ 的|de 好朋友|hǎopéngyou ， 也|yě 是|shì 我|wǒ 的|de 家人|jiārén 。"], ask="“ 多多|Duōduo ” 是|shì ："),
                q(37, "B", words("上班|shàngbān", "看|kàn 电影|diànyǐng", "见|jiàn 同学|tóngxué"),
                  text=["我|Wǒ 星期天|xīngqītiān 不|bú 上班|shàngbān ， 要|yào 和|hé 孩子|háizi 去|qù 看|kàn 电影|diànyǐng 。"], ask="他|Tā 星期天|xīngqītiān 要|yào ："),
                q(38, "C", words("包子|bāozi", "面包|miànbāo", "面条儿|miàntiáor"),
                  text=["妈妈|Māma 中午|zhōngwǔ 做了|zuòle 面条儿|miàntiáor ， 大家|dàjiā 都|dōu 觉得|juéde 好吃|hǎochī 。"], ask="大家|Dàjiā 觉得|juéde 什么|shénme 好吃|hǎochī ？"),
                q(39, "C", words("8:00", "9:00", "9:30"),
                  text=["八|Bā 点|diǎn 太|tài 早|zǎo 了|le ， 我们|wǒmen 九|jiǔ 点|diǎn 半|bàn 见|jiàn 吧|ba 。"], ask="他|Tā 想|xiǎng 几|jǐ 点|diǎn 见|jiàn ？"),
                q(40, "A", words("工作|gōngzuò 忙|máng", "还|hái 在|zài 读书|dúshū", "到|dào 国外|guówài 了|le"),
                  text=["我|Wǒ 姐姐|jiějie 是|shì 医生|yīshēng ， 她|tā 工作|gōngzuò 很|hěn 忙|máng 。"], ask="姐姐|Jiějie ："),
            ],
        },
    ],
}


def check(paper, key_pdf):
    """Our answers against the official key; every question has its options."""
    import re
    text = "".join(p.get_text() for p in key_pdf)
    key = {int(n): a for n, a in re.findall(r"(\d+)．\s*([A-F])", text)}
    ours = {x["n"]: x["answer"] for p in paper["parts"] for x in p["questions"]}
    assert ours == key, {n: (ours.get(n), key.get(n)) for n in set(ours) | set(key) if ours.get(n) != key.get(n)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--zip", required=True)
    z = zipfile.ZipFile(ap.parse_args().zip)
    byname = names(z)
    pdf = lambda n: pymupdf.open(stream=io.BytesIO(z.read(byname[n])), filetype="pdf")

    check(HSK1, pdf("HSK（一级）样卷答案.pdf"))
    dest = OUT / HSK1["id"]
    dest.mkdir(parents=True, exist_ok=True)
    doc = pdf("HSK（一级）样卷.pdf")
    withpics = [i for i in range(len(doc)) if len(doc[i].get_image_info()) >= 6]
    row = lambda *ns: [f"1-{n}{x}" for n in ns for x in "abc"]
    bank = lambda n: [f"{n}{x}" for x in "abcdef"]
    for page, ids, across in zip(withpics, [row(0, 1, 2, 3), row(4, 5), bank(3), bank(5)], [3, 3, 2, 2], strict=True):
        pictures(doc, page, dest, ids, across)
    with tempfile.NamedTemporaryFile(suffix=".mp3") as f:
        f.write(z.read(byname["HSK（一级）样卷.mp3"]))
        f.flush()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-ac", "1", "-ar", "24000", "-b:a", "48k", str(dest / "audio.mp3")], check=True)
    (dest / "paper.json").write_text(json.dumps(HSK1, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(dest.name, sum(p.stat().st_size for p in dest.iterdir()) // 1024, "KB", len(list(dest.glob("*.webp"))), "pictures")


if __name__ == "__main__":
    main()
