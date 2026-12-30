#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Меняет базовый URL сайта во всех файлах репозитория.

Использование:
    python tools/set_base_url.py <старый_базовый_URL> <новый_базовый_URL>

Пример (переезд с GitHub Pages на собственный домен):
    python tools/set_base_url.py https://username.github.io/motivator-edu-site/ https://motivator-edu.ru/

Скрипт заменяет адреса в HTML (canonical, Open Graph, JSON-LD), sitemap.xml,
robots.txt, llms.txt, llms-full.txt, api/*.json и README.md.
После запуска проверьте изменения командой `git diff` и сделайте коммит.
"""
import os
import sys

EXTS = {".html", ".txt", ".xml", ".json", ".md", ".webmanifest"}
SKIP_DIRS = {".git", "tools", "node_modules"}


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)

    old = sys.argv[1].strip().rstrip("/")
    new = sys.argv[2].strip().rstrip("/")
    if not old.startswith("https://") or not new.startswith("https://"):
        print("Оба адреса должны начинаться с https://")
        sys.exit(1)

    site = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    changed = []

    for root, dirs, files in os.walk(site):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for name in files:
            if os.path.splitext(name)[1].lower() not in EXTS:
                continue
            path = os.path.join(root, name)
            try:
                with open(path, encoding="utf-8") as f:
                    text = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            updated = text.replace(old + "/", new + "/").replace(old, new)
            if updated != text:
                with open(path, "w", encoding="utf-8", newline="\n") as f:
                    f.write(updated)
                changed.append(os.path.relpath(path, site).replace("\\", "/"))

    print("Обновлено файлов: %d" % len(changed))
    for rel in sorted(changed):
        print("  -", rel)
    print("Новый базовый URL: %s/" % new)
    print("Дальше: git diff, git add -A, git commit, git push.")


if __name__ == "__main__":
    main()
