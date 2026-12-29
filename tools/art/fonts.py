#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.13"
# dependencies = ["fonttools[woff]==4.69.1"]
# ///
"""Convert the reference game's two local WOFF2 subsets into Godot fonts."""
from pathlib import Path
from sys import argv
from tempfile import TemporaryDirectory

from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


def convert(folder: str, pattern: str, name: str, weight: int | None = None) -> None:
    source = Path(argv[1]) / "node_modules" / folder / "files"
    with TemporaryDirectory() as work:
        paths = []
        for script in ("latin", "cyrillic"):
            font = TTFont(source / pattern.format(script))
            if weight is not None:
                font = instantiateVariableFont(font, {"wght": weight})
            font.flavor = None
            path = str(Path(work) / f"{script}.ttf")
            font.save(path)
            paths.append(path)
        merged = Merger().merge(paths)
        merged.save(f"assets/fonts/{name}.ttf")


convert("@fontsource-variable/alegreya", "alegreya-{}-wght-normal.woff2", "Alegreya", 700)
convert("@fontsource/fira-sans", "fira-sans-{}-400-normal.woff2", "FiraSans")
convert("@fontsource/fira-sans", "fira-sans-{}-600-normal.woff2", "FiraSans-Semibold")
