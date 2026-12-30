#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Синхронизирует встроенный каталог обучения в Китае (папка catalog/) с исходным приложением.

Что делает:
  1. Скачивает index.html, стили, скрипты, логотип и catalog.json с исходного адреса.
  2. Удаляет из catalog.json архивные программы: закрытые наборы (admissionStatus=closed / closed=true),
     архивные (admittedStatus=archived / archived=true) и программы с прошедшим дедлайном (по дате в Китае).
     Профили (profiles) не трогаем: программы ссылаются на них по индексу.
  3. Адаптирует index.html под основной сайт:
     - фирменный favicon основного сайта;
     - canonical, Open Graph, JSON-LD (с актуальным числом программ и вузов);
     - ссылки «На основной сайт» и логотип ведут на ../index.html (в той же вкладке);
     - удаляет скрипт Cloudflare, который вставляет хостинг исходного приложения.
  4. Патчит app.js: повтор загрузки catalog.json при сбое, скрытие архивных программ на лету
     (дедлайн может пройти уже после синхронизации), бейдж «ID» вместо «SCG ID».
  5. Кладёт готовые файлы в ../catalog/.

Запуск:
    python tools/sync_catalog.py
    python tools/sync_catalog.py --source https://другой-адрес-каталога/
    python tools/sync_catalog.py --keep-archived   # оставить архивные программы
"""
import argparse
import collections
import datetime
import json
import os
import re
import sys
import urllib.request

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DST = os.path.join(SITE, "catalog")
# Базовый адрес основного сайта (поменяйте при переезде на свой домен)
BASE = "https://ruslanck.github.io/motivator-edu-site/"
DEFAULT_SOURCE = "https://motivator-china-catalog.palemast129.chatgpt.site/"
APP_JS_VERSION = "motivator-6"
FILES = [
    "style.css", "program-admissions.css", "program-compare.css",
    "program-admissions.js", "program-compare.js", "app.js",
    "catalog.json", "motivator-logo.png",
]
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=180) as resp:
        return resp.read()


# ---------------------------------------------------------------------------
# Архивные программы
# ---------------------------------------------------------------------------
def china_today():
    """Сегодняшняя дата в Китае (UTC+8) в формате YYYY-MM-DD — как в app.js (todayInChina)."""
    return (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=8)).strftime("%Y-%m-%d")


def _s(v):
    return "" if v is None else str(v).strip().lower()


def archive_status(pr, today):
    """Повторяет archiveStatus() из app.js: 'closed' | 'deadline' | 'archived' | ''."""
    explicit = _s(pr.get("admissionStatus"))
    if explicit == "closed" or pr.get("closed") is True:
        return "closed"
    dl = pr.get("deadline")
    if dl and re.match(r"^\d{4}-\d{2}-\d{2}$", str(dl)) and str(dl) < today:
        return "deadline"
    if explicit == "archived" or pr.get("archived") is True:
        return "archived"
    return ""


def filter_catalog(data, today):
    active, removed = [], collections.Counter()
    for pr in data.get("programs", []):
        st = archive_status(pr, today)
        if st:
            removed[st] += 1
        else:
            active.append(pr)
    data["programs"] = active
    data["archiveFilteredAt"] = today
    data["archivedProgramsRemoved"] = int(sum(removed.values()))
    return data, removed


def approx(n):
    """7097 -> '7 000+', 1409 -> '1 400+'."""
    if n >= 1000:
        return "{:,}".format(n // 100 * 100).replace(",", " ") + "+"
    return str(n)


# ---------------------------------------------------------------------------
# Правка app.js
# ---------------------------------------------------------------------------
def patch_app_js(text, keep_archived=False):
    # 1. Повтор загрузки данных при сетевом сбое
    old = "fetch('./catalog.json?v=scg20261220d',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).then(data=>{"
    new = ("const loadCatalog=(attempt=0)=>fetch('./catalog.json?v=scg20261220d',{cache:'no-cache'})"
           ".then(r=>{if(!r.ok)throw Error('catalog');return r.json()})"
           ".catch(err=>{if(attempt<2)return new Promise(res=>setTimeout(res,700*(attempt+1))).then(()=>loadCatalog(attempt+1));throw err});"
           "loadCatalog().then(data=>{")
    if "loadCatalog(" not in text and old in text:
        text = text.replace(old, new, 1)
        print("  app.js: добавлен повтор загрузки данных каталога")

    # 2. Архивные программы скрываются на лету (дедлайн может пройти после синхронизации)
    old_filter = "programs:(data.programs||[]).map((p,i)=>normalize({...data.profiles?.[p.profile],...p},i,'programs')),universities:"
    new_filter = "programs:(data.programs||[]).map((p,i)=>normalize({...data.profiles?.[p.profile],...p},i,'programs')).filter(p=>!archiveStatus(p)),universities:"
    if keep_archived:
        if ".filter(p=>!archiveStatus(p))" in text:
            text = text.replace(".filter(p=>!archiveStatus(p))", "", 1)
            print("  app.js: скрытие архивных программ отключено (--keep-archived)")
    elif ".filter(p=>!archiveStatus(p))" not in text and old_filter in text:
        text = text.replace(old_filter, new_filter, 1)
        print("  app.js: добавлено скрытие архивных программ на лету")

    # 3. Бейдж «SCG ID: …» → «ID: …»
    old_badge = "'<span class=\"source-id\" aria-label=\"Идентификатор SCG '+esc(id)+'\">SCG ID: '+esc(id)+'</span>'"
    new_badge = "'<span class=\"source-id\" aria-label=\"Идентификатор '+esc(id)+'\">ID: '+esc(id)+'</span>'"
    if old_badge in text:
        text = text.replace(old_badge, new_badge, 1)
        print("  app.js: бейдж «SCG ID» заменён на «ID»")
    return text


# ---------------------------------------------------------------------------
# Правка index.html
# ---------------------------------------------------------------------------
def patch_html(html, stats):
    active = stats["active"]
    unis = stats["universities"]
    as_of = stats["asOf"]
    filtered_at = stats["archiveFilteredAt"]
    archived_note = (
        "Показаны только актуальные наборы: программы с закрытым приёмом и прошедшими сроками подачи скрыты."
        if stats["archivedRemoved"] else ""
    )
    short_desc = ("Русскоязычный каталог программ обучения в Китае: %s актуальных программ, %s вузов и школ, "
                  "поиск, фильтры, сроки подачи и стоимость в юанях." % (approx(active), approx(unis)))

    # 1. Скрипт Cloudflare, который добавляет хостинг исходного приложения
    html = re.sub(r"<script>\(function\(\)\{function c\(\)\{var b=a\.contentDocument.*?</script>", "", html, flags=re.S)

    # 2. Favicon основного сайта
    html = re.sub(r'<link rel="icon" href="data:image/svg\+xml,[^"]*">',
                  '<link rel="icon" href="../assets/img/favicon.svg" type="image/svg+xml">', html, count=1)

    # 3. Заголовок, description, canonical, Open Graph, JSON-LD
    html = html.replace("<title>Учёба в Китае · Мотиватор</title>",
                        "<title>Учёба в Китае — каталог программ обучения | Motivator Global Education</title>", 1)
    html = re.sub(r'<meta name="description" content="[^"]*">',
                  '<meta name="description" content="' + short_desc + '">', html, count=1)
    head_add = (
        '\n<link rel="canonical" href="' + BASE + 'catalog/">'
        '\n<meta name="robots" content="index, follow">'
        '\n<meta name="author" content="Motivator Global Education">'
        '\n<meta property="og:type" content="website">'
        '\n<meta property="og:site_name" content="Motivator Global Education">'
        '\n<meta property="og:locale" content="ru_RU">'
        '\n<meta property="og:title" content="Учёба в Китае — каталог программ обучения | Motivator Global Education">'
        '\n<meta property="og:description" content="' + short_desc.replace('"', '&quot;') + '">'
        '\n<meta property="og:url" content="' + BASE + 'catalog/">'
        '\n<meta property="og:image" content="' + BASE + 'assets/img/hero-students.jpg">'
        '\n<meta name="twitter:card" content="summary_large_image">'
        '\n<meta name="twitter:title" content="Учёба в Китае — каталог программ обучения | Motivator Global Education">'
        '\n<meta name="twitter:description" content="' + short_desc.replace('"', '&quot;') + '">\n'
    )
    jsonld = [
        {
            "@context": "https://schema.org", "@type": "WebApplication",
            "name": "Учёба в Китае — каталог программ обучения Motivator",
            "url": BASE + "catalog/",
            "description": "Русскоязычный каталог программ обучения в Китае: поиск по названию, городу и специальности, фильтры по языку, сроку подачи и стоимости, сравнение программ и подбор по возрасту, образованию и бюджету. " + archived_note,
            "applicationCategory": "EducationalApplication", "operatingSystem": "Any",
            "browserRequirements": "Requires JavaScript", "inLanguage": "ru-RU", "isAccessibleForFree": True,
            "provider": {"@id": BASE + "#organization"}, "about": {"@type": "Thing", "name": "Обучение в Китае"},
            "datePublished": "2026-12-30", "dateModified": filtered_at,
        },
        {
            "@context": "https://schema.org", "@type": "CollectionPage", "@id": BASE + "catalog/#webpage",
            "url": BASE + "catalog/", "name": "Учёба в Китае — каталог программ обучения",
            "description": "Каталог программ обучения в Китае: %d актуальных программ и %d вузов и школ (данные каталога на %s; архивные наборы скрыты)." % (active, unis, as_of),
            "inLanguage": "ru-RU", "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": BASE + "#organization"},
            "dateModified": filtered_at,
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
    html = re.sub(r"\./app\.js\?v=[^\"]+", "./app.js?v=" + APP_JS_VERSION, html)
    return html


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT_SOURCE)
    ap.add_argument("--keep-archived", action="store_true", help="не удалять архивные программы (закрытые наборы и прошедшие дедлайны)")
    args = ap.parse_args()
    source = args.source.rstrip("/") + "/"
    os.makedirs(DST, exist_ok=True)
    today = china_today()

    print("Источник:", source)
    print("Дата фильтра архива (Китай):", today)

    # Локальная версия содержит собственные фильтры и импорт Study in China Global.
    # Не заменяем её старым снимком или интерфейсом из исходного приложения.
    current = os.path.join(DST, "catalog.json")
    if os.path.exists(current):
        with open(current, encoding="utf-8") as f:
            local = json.load(f)
        obj = json.loads(fetch(source + "catalog.json"))
        if not obj.get("programs") or not obj.get("universities") or not obj.get("profiles"):
            ap.error("Неполная выгрузка каталога")
        if obj.get("asOf", "") <= local["asOf"]:
            print("Локальная версия не старее источника. Применяется только фильтр архива.")
            obj = local
        else:
            incoming = {p["scgId"] for p in obj["programs"]}
            missing = [p for p in local["programs"] if not archive_status(p, today) and p["scgId"] not in incoming]
            if missing:
                ap.error(f"В источнике отсутствуют {len(missing)} активных программ. Проверьте выгрузку перед заменой.")
        if not args.keep_archived:
            previous = obj.get("archivedProgramsRemoved", 0)
            obj, removed = filter_catalog(obj, today)
            obj["archivedProgramsRemoved"] = previous + sum(removed.values())
        with open(current + ".tmp", "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(current + ".tmp", current)
        print("Программ:", len(obj["programs"]), "Обновите счётчики, затем запустите python tools/build_pages.py.")
        return

    # 1. Файлы
    for fn in FILES:
        data = fetch(source + fn)
        if fn == "app.js":
            data = patch_app_js(data.decode("utf-8"), keep_archived=args.keep_archived).encode("utf-8")
        if fn == "catalog.json":
            obj = json.loads(data.decode("utf-8"))
            removed = collections.Counter()
            if not args.keep_archived:
                obj, removed = filter_catalog(obj, today)
            stats = {
                "active": len(obj.get("programs", [])),
                "universities": len(obj.get("universities", [])),
                "profiles": len(obj.get("profiles", [])),
                "asOf": obj.get("asOf", today),
                "archiveFilteredAt": obj.get("archiveFilteredAt", today),
                "archivedRemoved": int(sum(removed.values())),
                "removedDetail": dict(removed),
            }
            data = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            print("  Данные каталога: asOf=%s, актуальных программ=%d, вузов и школ=%d, профилей=%d, удалено архивных=%d %s" % (
                stats["asOf"], stats["active"], stats["universities"], stats["profiles"], stats["archivedRemoved"], dict(removed)))
        with open(os.path.join(DST, fn), "wb") as f:
            f.write(data)
        print("  %-28s %8.1f KB" % (fn, len(data) / 1024))

    # 2. index.html
    html = fetch(source).decode("utf-8", "replace")
    html = patch_html(html, stats)
    leftovers = re.findall(r"https?://[^\"'\s<>]*(?:motivator-edu\.ru|chatgpt\.site|palemast)[^\"'\s<>]*", html)
    with open(os.path.join(DST, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("  index.html записан, внешних ссылок на исходный хостинг:", len(leftovers))
    print("Готово. Не забудьте обновить цифры в промо-блоках основного сайта, llms.txt, api/company.json и README, если число программ изменилось.")


if __name__ == "__main__":
    main()
