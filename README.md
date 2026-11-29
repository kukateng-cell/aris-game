# Aris Game · 行军手记 Marchward

純前端（HTML / CSS / JavaScript）的單頁策略遊戲，無需後端或建置工具即可執行。

## 線上遊玩

<https://kukateng-cell.github.io/aris-game/>（由 GitHub Pages 從 `main` 分支根目錄部署）

## 目錄結構

| 路徑 | 說明 |
| --- | --- |
| `index.html` | GitHub Pages 入口頁（遊戲啟動畫面） |
| `marchward/dist/` | 網站版遊戲本體（`index.html` + JS / CSS / 圖像素材） |
| `marchward/build_offline.py` | 打包腳本：把 dist 內所有資源內嵌，產生單檔離線版 |
| `marchward/.openai/hosting.json` | 靜態網站部署設定（靜態目錄指向 `dist`） |
| `行军手记.html` | 由 `build_offline.py` 產生的單檔離線版（約 4.7 MB，雙擊即可遊玩） |

## 執行方式

**網站版**：直接用瀏覽器開啟 `marchward/dist/index.html`，或把 `marchward/dist/` 當成靜態網站根目錄部署。

**離線單檔版**：直接開啟 `行军手记.html`，所有圖片與腳本皆已內嵌，可離線遊玩。

## 重新產生離線版

```bash
cd marchward
python build_offline.py
```

腳本會讀取 `dist/` 內的 HTML、CSS、JS 與 `dist/assets/` 素材，輸出到上層目錄的 `行军手记.html`。
