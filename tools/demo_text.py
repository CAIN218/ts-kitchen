"""確認用のデモ（demo/）だけの文章の直し（2026-12-22 yuga「最終改善」の4）。理由と変更前後の表は docs/TEXT_REVIEW.md。
ページ: [(今の文章, 変更後), …]。1つも見つからない時は build_demo.py が止まる（元の文章が変わったことに気づけるように）。
営業時間・アレルギー・認証・商品仕様・キャンセル条件・会社情報・規約の事実は、ここでは変えない"""
JA = {
    "": [
        ("他のアレルギーにも</span></b>", "その他の食物アレルギーについて</span></b>"),
        ("ご予約は5日前まで", "ご注文は5日前まで"),
        (">ご相談</span></a>", ">ケータリングのご相談</span></a>"),
        ("無料相談を予約", "無料相談を申し込む"),
    ],
    "about": [
        ("食の多様化を広げる。", "食の選択肢を広げる。"),
        ("食の多様化を広げることが", "食の選択肢を広げることが"),
        ("豊富なグルテンフリーやアレルギー対応の経験と知識を活かして、事業をしています。", "グルテンフリーやアレルギー対応の豊富な経験と知識を活かして、事業を行っています。"),
        ("世界的標準に合わせたアジア初のグルテンフリーレストランであり、日本に画期的なグルテンフリーを伝える人として、ジャパンタイムズの一面になり、",
         "世界標準に合わせたアジア初のグルテンフリーレストランとして、また、日本に画期的なグルテンフリーを伝える人として、ジャパンタイムズの一面で紹介され、"),
    ],
    "consulting": [
        ("対面・オンライン両方対応。", "対面・オンラインの両方に対応しています。"),
        ("700以上のレシピを作ってきた。", "700以上のレシピを作ってきました。"),
        ("無料相談を予約", "無料相談を申し込む"),
    ],
    "media": [("題名", "件名"), ("への取材・メディア掲載のお問い合わせフォーム。", "へのお問い合わせフォーム。取材、コンサルティング、ケータリング・お弁当、卸売のご相談など。")],
    "news/harajuku-desserts": [("グルテンフリーのデザートをまもなく始めます。", "グルテンフリーのデザートの提供をまもなく開始します。"), ("始まる日が決まりましたら、", "開始日が決まりましたら、")],
}
_CONS = [("Current-state assessment &amp;", "Business review &amp;"), ("sales improvement advisory", "sales improvement advice"), ("Book a free 30-minute consultation", "Get a free 30-minute consultation")]
EN = {
    "": _CONS + [
        ("（L.O. ", " (last order "), ("）</td>", ")</td>"),
        ("Other allergies</span></b>", "Other food allergies</span></b>"),
        (">Ask us</span></a>", ">Ask about catering</span></a>"),
        ("businesses who would", "businesses that would"),
        ("Available at Our Restaurants", "Available at our restaurants"), ("Follow Us", "Follow us"), ("View All", "View all"),
    ],
    "products": [("businesses who would", "businesses that would"), ("Available at Our Restaurants", "Available at our restaurants")],
    "about": [
        ("Expanding food diversity.", "Expanding food choices."), ("Our vision is to expand food diversity", "Our vision is to expand food choices"),
        ('<b>5<small><span lang="en">0,000</span></small></b>', "<b>50,000</b>"),   # 「5」だけ大きく出ていた
        ("About Us</span></h1>", "About us</span></h1>"),
        ('alt="オーナー兼シェフ 飯野孝子"', 'alt="Takako Iino, Owner &amp; Chef"'), ('alt="The Japan Times 2021年6月の記事"', 'alt="June 2021 article in The Japan Times"'),
    ],
    "consulting": _CONS + [
        ("inbound strategy", "inbound tourism strategy"), ("A direct answer to inbound demand", "Meet the needs of international visitors"),
        ('alt="飯野孝子 / Takako Iino"', 'alt="Takako Iino, Owner &amp; Chef"'),
    ],
    "news": [("What's New", "News")],
    "news/harajuku-all-day-dining": [("Back to What's New", "Back to news"), ("What's New", "News")],
    "news/harajuku-desserts": [("Back to What's New", "Back to news"), ("What's New", "News")],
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
