#!/usr/bin/env python3
import argparse
import datetime as dt
import os
import re
import sys


def slugify(text: str) -> str:
    text = text.strip().lower()
    text = re.sub(r"\s+", "-", text)
    text = re.sub(r"[^a-z0-9._-]", "", text)
    text = re.sub(r"-+", "-", text)
    text = text.strip("-._")
    return text


def build_default_slug(title: str) -> str:
    candidate = slugify(title)
    if candidate:
        return candidate
    timestamp = dt.datetime.now().strftime("%Y%m%d-%H%M%S")
    return f"novel-{timestamp}"


def ensure_dir(path: str) -> None:
    os.makedirs(path, exist_ok=True)


def write_file(path: str, content: str, force: bool) -> None:
    if os.path.exists(path) and not force:
        raise FileExistsError(f"File exists: {path}")
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Create a light novel output scaffold in outputs/<slug>."
    )
    parser.add_argument("--title", required=True, help="Working title")
    parser.add_argument("--slug", help="Folder name override (ASCII recommended)")
    parser.add_argument(
        "--outputs-dir", default="outputs", help="Base outputs directory"
    )
    parser.add_argument(
        "--japanese-filenames",
        action="store_true",
        help="Use Japanese filenames for the three required files",
    )
    parser.add_argument("--force", action="store_true", help="Overwrite existing")

    args = parser.parse_args()

    slug = args.slug or build_default_slug(args.title)
    base_dir = os.path.abspath(args.outputs_dir)
    target_dir = os.path.join(base_dir, slug)

    if os.path.exists(target_dir) and not args.force:
        print(f"Target directory exists: {target_dir}", file=sys.stderr)
        print("Use --force to overwrite files.", file=sys.stderr)
        return 2

    ensure_dir(target_dir)

    if args.japanese_filenames:
        world_name = "世界観設定.md"
        characters_name = "キャラクター設定.md"
        novel_name = "小説本体.md"
    else:
        world_name = "world.md"
        characters_name = "characters.md"
        novel_name = "novel.md"

    world_path = os.path.join(target_dir, world_name)
    characters_path = os.path.join(target_dir, characters_name)
    novel_path = os.path.join(target_dir, novel_name)

    world_content = "# 世界観設定\n\n## 概要\n\n## ルール・システム\n\n## 社会・組織\n\n## 日常ディテール\n\n## 主要ロケーション\n"
    characters_content = (
        "# キャラクター設定\n\n## 主人公\n\n## メインキャラ\n\n## 敵対/対立勢力\n\n## 人間関係図\n"
    )
    novel_content = "# 小説本体\n\n## 全体あらすじ\n\n## 章構成（アウトライン）\n\n## 本文\n"

    try:
        write_file(world_path, world_content, args.force)
        write_file(characters_path, characters_content, args.force)
        write_file(novel_path, novel_content, args.force)
    except FileExistsError as exc:
        print(str(exc), file=sys.stderr)
        return 2

    print("Created:")
    print(f"- {world_path}")
    print(f"- {characters_path}")
    print(f"- {novel_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
