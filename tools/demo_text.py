"""確認用のデモ（demo/）だけの文章の直し（2026-12-22 yuga「最終改善」の4）。理由と変更前後の表は docs/TEXT_REVIEW.md。
ページ: [(今の文章, 変更後), …]。1つも見つからない時は build_demo.py が止まる（元の文章が変わったことに気づけるように）。
営業時間・アレルギー・認証・商品仕様・キャンセル条件・会社情報・規約の事実は、yuga の答えが出たものだけ変える（2026-12-23。docs/STORE_CHECKLIST.md の番号を付けた）"""
# 17 受賞の正式な名前（2019年10月18日の発表文の書き方）
_AWARD = [('alt="Food Action Nippon Award 2019"><span lang="ja">フードアクションニッポン<br>アワード2019', 'alt="フード・アクション・ニッポン アワード 2019"><span lang="ja">フード・アクション・ニッポン<br>アワード 2019')]
# 20 原宿店のオープン日
_OPEN = [('<time datetime="2026-04">2026.04</time>', '<time datetime="2026-04-03">2026.04.03</time>')]
JA = {
    "": _AWARD + _OPEN + [
        ("他のアレルギーにも</span></b>", "その他の食物アレルギーについて</span></b>"),
        ("ご予約は5日前まで", "ご注文は5日前まで"),
        ("グルテンフリーが基本、他のアレルギーにも対応", "すべてグルテンフリーベース"), ("ベジタリアン・ヴィーガンもご相談ください", "ヴィーガン、ベジタリアンやその他アレルギーにも可能な限り対応します"),   # 7（2026-12-24 yuga の文）
        (">ご相談</span></a>", ">ケータリングのご相談</span></a>"),
        ("無料相談を予約", "無料相談を申し込む"),
    ],
    "about": _AWARD + [
        ("農林水産省主催 Food Action Nippon Award 2019 アマゾン賞", "農林水産省主催 フード・アクション・ニッポン アワード 2019 受賞（アマゾンジャパン合同会社選出）"),
        ("食の多様化を広げる。", "食の選択肢を広げる。"),
        ("食の多様化を広げることが", "食の選択肢を広げることが"),
        ("豊富なグルテンフリーやアレルギー対応の経験と知識を活かして、事業をしています。", "グルテンフリーやアレルギー対応の豊富な経験と知識を活かして、事業を行っています。"),
        ("世界的標準に合わせたアジア初のグルテンフリーレストランであり、日本に画期的なグルテンフリーを伝える人として、ジャパンタイムズの一面になり、",
         "世界標準に合わせたアジア初のグルテンフリー認証レストランとして、また、日本に画期的なグルテンフリーを伝える人として、ジャパンタイムズの一面で紹介され、"),
    ],
    "consulting": _AWARD + [
        ("対面・オンライン両方対応。", "対面・オンラインの両方に対応しています。"),
        ("700以上のレシピを作ってきた。", "700以上のレシピを作ってきました。"),
        ("無料相談を予約", "無料相談を申し込む"),
    ],
    "menu": _AWARD + [   # 5
        ("限られたスペースでの調理になります為、全ての食事の", "限られたスペースでの調理になります為、対応できないアレルギーがございます。また、全ての食事の"),
    ],
    "products": _AWARD + [("ニッポン アワード2019 受賞", "ニッポン アワード 2019 受賞")],
    "privacy": [("題名", "件名")],   # 10
    "news": _OPEN + [("2026年4月に原宿店がオープンしました", "2026年4月3日に原宿店がオープンしました")],
    "news/harajuku-all-day-dining": _OPEN,
    "media": _AWARD + [("題名", "件名"), ("への取材・メディア掲載のお問い合わせフォーム。", "へのお問い合わせフォーム。取材、コンサルティング、ケータリング・お弁当、卸売のご相談など。")],
    "news/harajuku-desserts": _OPEN + [("グルテンフリーのデザートをまもなく始めます。", "グルテンフリーのデザートの提供をまもなく開始します。"), ("始まる日が決まりましたら、", "開始日が決まりましたら、")],
}
_CONS = [("Current-state assessment &amp;", "Business review &amp;"), ("sales improvement advisory", "sales improvement advice"), ("Book a free 30-minute consultation", "Get a free 30-minute consultation")]
EN = {
    "": _CONS + _OPEN + [
        ("（L.O. ", " (last order "), ("）</td>", ")</td>"),
        ("Other allergies</span></b>", "Other food allergies</span></b>"),
        (">Ask us</span></a>", ">Ask about catering</span></a>"),
        ("Gluten-free at its core, with other allergies accommodated", "All our catering starts from a gluten-free base"), ("Vegetarian and vegan options available", "We accommodate vegan and vegetarian diets and other allergies as far as possible"),   # 7
        ("businesses who would", "businesses that would"),
        ("Available at Our Restaurants", "Available at our restaurants"), ("Follow Us", "Follow us"), ("View All", "View all"),
    ],
    "menu": [("because we cook in a limited space, we cannot guarantee", "because we cook in a limited space, there are some allergies we cannot accommodate, and we cannot guarantee")],   # 5
    "products": [("businesses who would", "businesses that would"), ("Available at Our Restaurants", "Available at our restaurants")],
    "about": [
        ("As Asia's first gluten-free restaurant built to international standards", "As Asia's first certified gluten-free restaurant, built to international standards"),   # 14
        ("Food Action Nippon Award 2019 (MAFF), Amazon Award", "Food Action Nippon Award 2019 (MAFF), selected by Amazon Japan"),   # 17
        ("Takako Iino, Representative Director", "Takako Iino, CEO"),   # 18
        ("Expanding food diversity.", "Expanding food choices."), ("Our vision is to expand food diversity", "Our vision is to expand food choices"),
        ('<b>5<small><span lang="en">0,000</span></small></b>', "<b>50,000</b>"),   # 「5」だけ大きく出ていた
        ("About Us</span></h1>", "About us</span></h1>"),
        ('alt="オーナー兼シェフ 飯野孝子"', 'alt="Takako Iino, Owner &amp; Chef"'), ('alt="The Japan Times 2021年6月の記事"', 'alt="June 2021 article in The Japan Times"'),
    ],
    "consulting": _CONS + [
        ("inbound strategy", "inbound tourism strategy"), ("A direct answer to inbound demand", "Meet the needs of international visitors"),
        ('alt="飯野孝子 / Takako Iino"', 'alt="Takako Iino, Owner &amp; Chef"'),
    ],
    "news": _OPEN + [("opened in April 2026", "opened on April 3, 2026"), ("What's New", "News")],
    "news/harajuku-all-day-dining": _OPEN + [("Back to What's New", "Back to news"), ("What's New", "News")],
    "news/harajuku-desserts": _OPEN + [("Back to What's New", "Back to news"), ("What's New", "News")],
}
# 英語の下層ページには、検索結果に出る説明がなかった。日本語の説明と同じ内容
DESC_EN = {
    "menu": "Gluten-free menus for Harajuku, Roppongi and Ueno-Hirokoji. Dishes and drinks made without wheat, barley or rye.",
    "products": "Original products from Gluten Free T's Kitchen, including tempura batter mix and hot sauce. Sold at our restaurants only. Wholesale inquiries are welcome.",
    "about": "About Iino Corporation: the concept, vision and history of Gluten Free T's Kitchen, Asia's first certified gluten-free restaurant.",
    "consulting": "GFCO certification support, gluten-free product development and business reviews. Consulting for businesses by the founder of Asia's first GIG-certified restaurant.",
    "media": "Contact form for Gluten Free T's Kitchen (Iino Corporation): media, consulting, catering and bento, wholesale and other inquiries.",
    "news": "News from Gluten Free T's Kitchen.",
    "news/harajuku-all-day-dining": "From January 1, our Harajuku restaurant is open from 12 PM straight through to 10 PM on weekdays, with no midday break. Weekend hours stay the same.",
    "news/harajuku-desserts": "Gluten-free desserts are launching soon at our Harajuku restaurant: seven kinds, from cakes and tarts to éclairs, cream puffs, macarons and cookies.",
    "privacy": "Privacy Policy of Gluten Free T's Kitchen.",
}
