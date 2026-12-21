"""Build the portable, single-file version of Marchward using Python 3."""

import base64
import json
import re
from pathlib import Path


PROJECT = Path(__file__).resolve().parent
DIST = PROJECT / "dist"
OUTPUT = PROJECT.parent / "行军手记.html"
MIME = {".mp3": "audio/mpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml"}


def read(name):
    return (DIST / name).read_text(encoding="utf-8")


def css_variable(name):
    return "--marchward-" + name.replace(".", "-")


def main():
    assets = {}
    for path in sorted((DIST / "assets").iterdir()):
        payload = base64.b64encode(path.read_bytes()).decode("ascii")
        assets[path.name] = [MIME[path.suffix], payload]

    def asset_name(name):
        if name not in assets:
            raise ValueError(f"Missing asset: {name}")
        return name

    def static_asset(match):
        mime, payload = assets[asset_name(match[1])]
        return f'"data:{mime};base64,{payload}"'

    def stylesheet(match):
        css = read(match[1])
        css = re.sub(
            r"""url\(\s*["']?assets/([\w.-]+)["']?\s*\)""",
            lambda m: f"var({css_variable(asset_name(m[1]))})",
            css,
        )
        if re.search(r"\burl\(|@import\b", css):
            raise ValueError(f"Unbundled stylesheet reference in {match[1]}")
        return f"<style>\n{css}\n</style>"

    def script(name):
        js = read(name)
        # The game uses concatenation in HTML snippets and template literals
        # in its map renderer. Resolve both through the embedded asset table.
        def image_attribute(match):
            filename = match[1] + ("+'.webp'" if match[2] else "")
            return 'src="\'+marchwardFiles[' + filename + ']+\'"'

        js = re.sub(r'''src="assets/'\+([\w.]+)\+'(\.webp)?"''', image_attribute, js)
        js = js.replace(
            '`url("assets/${art}")`',
            '`url("${marchwardFiles[art]}")`',
        )
        js = js.replace('`assets/${unit.type}.webp`', "marchwardFiles[unit.type+'.webp']")
        js = js.replace('`assets/${name}.mp3`', "marchwardFiles[name+'.mp3']")
        js = js.replace("`assets/${TYPES[type].art || type+'.webp'}`", "marchwardFiles[TYPES[type].art || type+'.webp']")
        if "assets/" in js or re.search(r"\b(?:fetch|importScripts|XMLHttpRequest)\s*\(", js):
            raise ValueError(f"Unbundled runtime reference in {name}")
        return "<script>\n" + js.replace("</script", "<\\/script") + "\n</script>"

    html = read("index.html")
    scripts = re.findall(r'<script defer src="([^"]+)"></script>', html)
    html = re.sub(r'<script defer src="[^"]+"></script>', "", html)
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', stylesheet, html)
    html = re.sub(r'"assets/([\w.-]+)"', static_asset, html)
    if "assets/" in html or re.search(r'<(?:link|script)\b[^>]*(?:src|href)="(?!data:)', html):
        raise ValueError("Unbundled document reference")

    # Create each object URL once. Repeated portrait or stage changes keep
    # their DOM attributes compact. The browser releases these on page close.
    packed = json.dumps(assets, ensure_ascii=True, separators=(",", ":"))
    setup = """<script>
const marchwardFiles = Object.create(null);
for (const [name, [type, encoded]] of Object.entries(EMBEDDED_ASSETS)) {
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], {type}));
  marchwardFiles[name] = url;
  document.documentElement.style.setProperty('--marchward-' + name.replaceAll('.', '-'), 'url("' + url + '")');
}
</script>""".replace("EMBEDDED_ASSETS", packed)
    html = html.replace("</head>", setup + "\n</head>")
    html = html.replace("</body>", "\n".join(script(name) for name in scripts) + "\n</body>")
    html = re.sub(r"(?m)^[ \t]+$", "", html)
    OUTPUT.write_bytes(html.encode("utf-8"))
    print(f"Offline HTML: {OUTPUT.stat().st_size:,} bytes, {len(assets)} assets, {len(scripts)} scripts")


if __name__ == "__main__":
    main()
