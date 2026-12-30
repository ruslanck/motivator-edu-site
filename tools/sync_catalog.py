#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Синхронизирует встроенный каталог обучения в Китае (папка catalog/) с исходным приложением.

Что делает:
  1. Скачивает index.html, стили, скрипты, логотип и catalog.json с исходного адреса.
  2. Адаптирует index.html под основной сайт:
     - фирменный favicon основного сайта;
     - canonical, Open Graph, JSON-LD;
     - ссылки «На основной сайт» и логотип ведут на ../index.html (в той же вкладке);
     - удаляет скрипт Cloudflare, который вставляет хостинг исходного приложения.
  3. Кладёт готовые файлы в ../catalog/.

Запуск:
    python tools/sync_catalog.py
    python tools/sync_catalog.py --source https://другой-адрес-каталога/
"""
import argparse
import json
import os
import re
import sys
import urllib.request

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.join(SITE, "catalog")
# Базовый адрес основного сайта (поменяйте при переезде на свой домен, либо запустите tools/set_base_url.py и поправьте здесь)
BASE = "https://ruslanck.github.io/motivator-edu-site/"
DEFAULT_SOURCE = "https://motivator-china-catalog.palemast129.chatgpt.site/"
FILES = [
    "style.css", "program-admissions.css", "program-compare.css",
    "program-admissions.js", "program-compare.js", "app.js",
    "catalog.json", "motivator-logo.png",
]
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=120) as resp:
        return resp.read()


def patch_html(html):
    # 1. Скрипт Cloudflare, который добавляет хостинг исходного приложения
    html = re.sub(r"<script>\(function\(\)\{function c\(\)\{var b=a\.contentDocument.*?</script>", "", html, flags=re.S)

    # 2. Favicon основного сайта
    html = re.sub(r'<link rel="icon" href="data:image/svg\+xml,[^"]*">',
                  '<link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml">', html, count=1)

    # 3. Заголовок, canonical, Open Graph, JSON-LD
    html = html.replace("<title>Учёба в Китае · Мотиватор</title>",
                        "<title>Учёба в Китае — каталог программ обучения | Motivator Global Education</title>", 1)
    head_add = (
        '\n<link rel="canonical" href="' + BASE + 'catalog/">'
        '\n<meta name="robots" content="index, follow">'
        '\n<meta name="author" content="Motivator Global Education">'
        '\n<meta property="og:type" content="website">'
        '\n<meta property="og:site_name" content="Motivator Global Education">'
        '\n<meta property="og:locale" content="ru_RU">'
        '\n<meta property="og:title" content="Учёба в Китае — каталог программ обучения | Motivator Global Education">'
        '\n<meta property="og:description" content="Русскоязычный каталог программ обучения в Китае: 15 000+ программ, 1 400+ вузов и школ, поиск, фильтры, сроки подачи и стоимость в юанях.">'
        '\n<meta property="og:url" content="' + BASE + 'catalog/">'
        '\n<meta property="og:image" content="' + BASE + 'assets/img/hero-students.jpg">'
        '\n<meta name="twitter:card" content="summary_large_image">'
        '\n<meta name="twitter:title" content="Учёба в Китае — каталог программ обучения | Motivator Global Education">'
        '\n<meta name="twitter:description" content="15 000+ программ, 1 400+ вузов и школ Китая: поиск по специальности и городу, фильтры, сравнение, сроки подачи и цены в юанях.">\n'
    )
    jsonld = [
        {
            "@context": "https://schema.org", "@type": "WebApplication",
            "name": "Учёба в Китае — каталог программ обучения Motivator",
            "url": BASE + "catalog/",
            "description": "Русскоязычный каталог программ обучения в Китае: поиск по названию, городу и специальности, фильтры по языку, сроку подачи и стоимости, сравнение программ и подбор по возрасту, образованию и бюджету.",
            "applicationCategory": "EducationalApplication", "operatingSystem": "Any",
            "browserRequirements": "Requires JavaScript", "inLanguage": "ru-RU", "isAccessibleForFree": True,
            "provider": {"@id": BASE + "#organization"}, "about": {"@type": "Thing", "name": "Обучение в Китае"},
            "datePublished": "2026-12-30", "dateModified": "2026-12-20",
        },
        {
            "@context": "https://schema.org", "@type": "CollectionPage", "@id": BASE + "catalog/#webpage",
            "url": BASE + "catalog/", "name": "Учёба в Китае — каталог программ обучения",
            "description": "Каталог программ обучения в Китае: поиск, фильтры, сравнение программ, подбор по параметрам.",
            "inLanguage": "ru-RU", "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": BASE + "#organization"},
            "dateModified": "2026-12-20",
        },
        {
            "@context": "https://schema.org", "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Главная", "item": BASE},
                {"@type": "ListItem", "position": 2, "name": "Каталог программ обучения в Китае", "item": BASE + "catalog/"},
            ],
        },
    ]
    ld = "".join('<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + "</script>\n" for o in jsonld)
    html = html.replace("</head>", head_add + ld + "</head>", 1)

    # 4. Внутренние ссылки вместо внешнего домена (в той же вкладке)
    html = html.replace('<a class="top-link" href="https://motivator-edu.ru/" target="_blank" rel="noopener noreferrer">Наш сайт</a>',
                        '<a class="top-link" href="../index.html">На основной сайт</a>')
    html = html.replace('<a href="https://motivator-edu.ru/" target="_blank" rel="noopener noreferrer">Наш сайт</a>',
                        '<a href="../index.html">На основной сайт</a>')
    html = html.replace('<a class="brand" href="./" aria-label="Мотиватор, главная">', '<a class="brand" href="../index.html" aria-label="Мотиватор, главная">')
    html = html.replace('<a class="brand" href="./">', '<a class="brand" href="../index.html">')

    # 5. Своя версия app.js в ссылке — чтобы после обновлений браузеры не держали старый кэш
    html = re.sub(r"\./app\.js\?v=[^\"]+", "./app.js?v=motivator-2", html)
    return html


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT_SOURCE)
    args = ap.parse_args()
    source = args.source.rstrip("/") + "/"
    os.makedirs(DST, exist_ok=True)

    print("Источник:", source)
    for fn in FILES:
        data = fetch(source + fn)
        # app.js: до двух повторов загрузки catalog.json при сетевом сбое (20 МБ на мобильном интернете)
        if fn == "app.js":
            text = data.decode("utf-8")
            old = "fetch('./catalog.json?v=scg20261220d',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{"
            new = ("const loadCatalog=(attempt=0)=>fetch('./catalog.json?v=scg20261220d',{cache:'no-cache'})"
                   ".then(r=>{if(!r.ok)throw Error('catalog');return r.json()})"
                   ".catch(err=>{if(attempt<2)return new Promise(res=>setTimeout(res,700*(attempt+1))).then(()=>loadCatalog(attempt+1));throw err});"
                   "loadCatalog().then(data=>{")
            if old in text:
                text = text.replace(old, new, 1)
                print("  app.js: добавлен повтор загрузки данных каталога")
            else:
                print("  app.js: шаблон загрузки не найден — оставлен без изменений")
            # Бейдж «SCG ID: …» → «ID: …»
            old_badge = "'<span class=\"source-id\" aria-label=\"Идентификатор SCG '+esc(id)+'\">SCG ID: '+esc(id)+'</span>'"
            new_badge = "'<span class=\"source-id\" aria-label=\"Идентификатор '+esc(id)+'\">ID: '+esc(id)+'</span>'"
            if old_badge in text:
                text = text.replace(old_badge, new_badge, 1)
                print("  app.js: бейдж «SCG ID» заменён на «ID»")
            data = text.encode("utf-8")
        with open(os.path.join(DST, fn), "wb") as f:
            f.write(data)
        print("  %-28s %8.1f KB" % (fn, len(data) / 1024))

    html = fetch(source).decode("utf-8", "replace")
    html = patch_html(html)
    leftovers = re.findall(r"https?://[^\"'\s<>]*(?:motivator-edu\.ru|chatgpt\.site|palemast)[^\"'\s<>]*", html)
    with open(os.path.join(DST, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("  index.html записан, внешних ссылок на исходный хостинг:", len(leftovers))

    try:
        data = json.load(open(os.path.join(DST, "catalog.json"), encoding="utf-8"))
        print("Данные каталога: asOf=%s, программ=%d, вузов и школ=%d, профилей=%d" % (
            data.get("asOf"), len(data.get("programs", [])), len(data.get("universities", [])), len(data.get("profiles", []))))
    except Exception as exc:
        print("Не удалось прочитать catalog.json:", exc)


if __name__ == "__main__":
    main()
