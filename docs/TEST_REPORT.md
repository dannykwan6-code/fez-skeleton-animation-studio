# 功能測試結果 — MUSE-04 Skeleton & Animation Studio

日期：2026-12-16
環境：Node v24.22.1 / npm 10.9.4；Three.js ^0.170.0、Vite ^6、TypeScript ^5.7、Vitest ^2.1
瀏覽器驗證：headless Chromium（SwiftShader WebGL），production build（`dist/`）經本機 HTTP 伺服。

## 1. 單元測試（`npm test`）

```
✓ src/lib/analysis.test.ts (6 tests)
✓ src/adapters/adapters.test.ts (3 tests)
Test Files  2 passed (2)
Tests       9 passed (9)
```

覆蓋：bone tree 嵌套次序、缺父骨骼當 root（陰性對照）、weight 色階兩端同 clamp、
weight 統計（受影響數/最大/平均）、無影響骨骼全零（陰性對照）、per-vertex weights、
adapter 路由（.glb/.gltf → glTF；.ans/.bsd → FEZ 佔位並明確拒絕猜解碼；未知格式 → null）。

## 2. Production build（`npm run build`）

- `tsc --noEmit` 通過（strict）。
- Vite build 成功；只有 chunk size 警告（Three.js 本體 ~616 kB / gzip ~160 kB），唔係錯誤。

## 3. 瀏覽器功能驗證（`?autotest=1`，真載入 GLB 後自動操作）

頁面輸出（原文）：

```json
{"boneCount":15,"clipNames":["Test_Wave_Procedural","Test_Bow_Procedural","Test_Step_Procedural"],
 "skeletonHelper":true,"selectedBone":"UpperArm_L",
 "weightStatsText":"骨骼UpperArm_L受影響頂點24 / 336最大權重1.000受影響頂點平均權重1.000",
 "manualRotationChangedPose":true,"manualRotationDeg":45,
 "playingAfterPlay":true,"timeAfterAdvance":0.5,"playingAfterPause":false,
 "timeAfterStop":0,"error":null}
```

即係逐項驗證咗：

| Acceptance Criteria | 結果 |
|---|---|
| 能成功載入 GLB | ✅ 測試 GLB（25,088 bytes）載入，15 骨 / 336 頂點 / 168 三角面 |
| 能顯示模型骨架 | ✅ `SkeletonHelper` 存在，截圖可見骨架線 |
| 能選擇及識別骨骼 | ✅ 選到 `UpperArm_L`（#3，父骨 Spine），樹狀圖高亮 + 3D 標記球 |
| 能觀察 Skin Weight | ✅ 開 weight 顯示，統計：受影響 24/336 頂點、最大權重 1.000；截圖紅色段 = 受影響範圍 |
| 能手動調整骨骼並觀察變形 | ✅ Z 旋轉滑桿調到 45°，骨骼 quaternion 確實改變（`manualRotationChangedPose: true`） |
| 能播放模型原有 Animation Clips | ✅ 3 條 clip 列出；Play 後時間推進到 0.5s，Pause 停，Stop 歸零 |
| 無重大 Console Error | ✅ headless Chromium `--enable-logging=stderr` 無任何 `CONSOLE` 訊息（dbus 等係 headless 環境噪音，唔係頁面錯誤） |

## 4. 截圖

`docs/screenshot-demo.png`（`?demo=1`：Wave clip 1.00s pose + UpperArm_L weight 顯示 +
骨架 + 樹狀圖 + 資訊面板，一張圖睇晒主要功能）。

## 5. 未驗證 / 限制

- 未用真實外部 GLB（例如 Blender 匯出嘅角色）試過；只用內置程序生成測試 rig 驗證。
  建議攞一個已知正常嘅 GLB 角色檔拖入去做真機確認。
- 未喺用戶 Windows 機 / 真 GPU 瀏覽器試；headless SwiftShader 只證明功能邏輯同渲染路徑通。
- `.gltf` 外部 `.bin`/貼圖引用唔支援（見 README 限制）。
- ANS/BSD 冇解碼（按要求）；`.ans`/`.bsd` 只會出明確錯誤訊息，單元測試有覆蓋。
