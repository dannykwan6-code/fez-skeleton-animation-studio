# FEZ Reborn — Skeleton & Animation Studio (MUSE-04)

獨立嘅瀏覽器 3D 工具，用嚟檢查角色 **Skeleton、Bone Hierarchy、Skinning Weights 同 Animation Clips**，
協助 FEZ Reborn 角色資產研究同 M010 動畫研究。

- **獨立專案**：唔修改 FEZ-Reborn 主遊戲，唔共用主遊戲 code。
- **技術**：Three.js（原生 `GLTFLoader` / `SkeletonHelper` / `AnimationMixer` / `OrbitControls`）+ TypeScript + Vite。
- **格式**：GLB / glTF（見下面限制）。
- **FEZ 自訂格式**：只預留 Adapter Interface，**冇猜測或解碼 ANS / BSD**（見「Adapter」一節）。
- **測試模型**：`public/models/test-rig-procedural.glb` 係程序生成嘅測試 rig，
  入面三條 clip（`Test_Wave_Procedural` 等）係程序生成測試動畫，
  **唔係原版 FEZ 模型，亦唔係原版 FEZ 動畫**。

![Demo screenshot](docs/screenshot-demo.png)

## 點行（Windows PowerShell）

需要 Node.js 20+。喺專案資料夾逐句打（PowerShell 唔好用 `&&` 連埋）：

```powershell
npm install
npm run dev
```

見到 `Local: http://localhost:5174/` 就用瀏覽器開嗰條連結。
開頁會自動載入測試模型，唔使另外揀檔都可以即刻試。

其他指令：

```powershell
npm test
npm run build
npm run preview
```

- `npm test`：Vitest 單元測試（bone tree、weight 統計/色階、adapter 路由）。
- `npm run build`：TypeScript 檢查 + Vite production build，輸出去 `dist/`。
- 重新生成測試 GLB（需要 Python 3）：`python scripts/generate_test_glb.py`
  （macOS/Linux 用 `python3`）。

## 使用說明

| 功能 | 點用 |
|---|---|
| 載入模型 | 「開啟 GLB / glTF…」揀檔，或者將 `.glb` 拖放入 3D 視窗；「載入測試模型」返去內置測試 rig |
| 3D Preview | 左鍵旋轉、滾輪縮放、右鍵平移；「框住模型」重新置中 |
| Skeleton Helper | 左邊「顯示」勾選開關骨架線（預設開，穿透顯示） |
| Bone Hierarchy Tree | 左邊樹狀圖，`#索引 + 名稱`，可搜尋過濾；撳一條骨即選擇 |
| 骨骼資訊 | 右邊顯示名稱、索引、父骨骼、子骨骼、本地/世界位置、本地旋轉；3D 入面有黃色標記球 |
| Skin Weight Visualization | 勾選後成個模型按「所選骨骼嘅權重」上色（藍 0 → 青 → 綠 → 黃 → 紅 1），轉骨即時更新；右邊有受影響頂點數、最大/平均權重統計 |
| 手動調整骨骼 | 右邊 X/Y/Z 旋轉滑桿（-180°~180°），即時睇變形；調整時自動暫停動畫。「還原呢條骨」/「還原 Bind Pose」回復原姿勢 |
| Animation Clips | 右邊清單撳 clip 即播放（顯示長度同 track 數） |
| Play / Pause / Stop | 底部工具列 ▶ ⏸ ⏹；Stop 會停兼返 Bind Pose、時間歸零 |
| Timeline | 底部滑桿拖動 scrub 到任意時間點（暫停狀態逐格睇姿勢） |
| 播放速度 / Loop | 右邊速度滑桿 0.10×~2.00×，Loop 勾選開關循環 |
| 資訊面板 | 左邊：檔案、Mesh/SkinnedMesh 數、頂點/三角面、骨骼數、Clip 數、模型尺寸 |

診斷用 URL 參數：`?demo=1`（固定 pose + weight 顯示，截圖用）、
`?autotest=1`（自動跑功能檢查，結果寫入頁面底部 `AUTOTEST {...}`）。

## Adapter Interface（FEZ M009/M010 預留）

UI 只依賴 `src/adapters/types.ts` 嘅 `ModelAdapter`：

```ts
interface ModelAdapter {
  id: string;
  label: string;
  extensions: string[];            // 例如 ['.glb', '.gltf']
  canLoad(fileName: string): boolean;
  load(data: ArrayBuffer, fileName: string): Promise<LoadedModel>;
}
interface LoadedModel {
  scene: THREE.Group;              // 入面要有 Bone 階層 + SkinnedMesh
  animations: THREE.AnimationClip[];
  sourceName: string;
  warnings: string[];
}
```

- `src/adapters/gltfAdapter.ts`：現行 GLB/glTF 實作（Three.js `GLTFLoader.parseAsync`）。
- `src/adapters/fezAdapter.ts`：`FezM009M010Adapter` 佔位。揀 `.ans`/`.bsd` 會得到
  明確錯誤訊息，**唔會嘗試猜格式**。等 M009（骨架/蒙皮）同 M010（動畫）研究有
  核實過嘅格式規格之後，喺呢度實作 `load()`：起 `THREE.Bone` 階層、
  `SkinnedMesh`（`skinIndex`/`skinWeight` + `Skeleton`）同 `AnimationClip[]`，
  樹狀圖、weight 視覺化、timeline 全部唔使改就用到。
- `src/adapters/index.ts`：registry，第一個 `canLoad()` 嘅 adapter 勝出。

## 後續整合 FEZ Reborn 嘅建議

1. **先定中間格式，唔好直接綁主遊戲**：M009/M010 研究產出先轉成 GLB（骨名、骨序、
   bind pose、clip 名跟研究結論），用呢個工具驗證骨架/權重/動畫啱唔啱，
   先至入主遊戲。工具同主遊戲之間只經 GLB + 文件交接，唔共用 code。
2. **骨名對照表做成文件**：研究確認嘅骨名/父子關係寫成一份 manifest（JSON/Markdown），
   工具嘅樹狀圖就係對照表嘅目視檢查；發現唔一致先改 manifest/轉換器，唔好喺工具入面硬改。
3. **動畫節奏研究（M010）**：用 timeline scrub + 0.1× 慢速逐格睇 startup/active/recovery，
   量到嘅幀數寫返研究文件；程序生成 clip 只作工具測試，唔可以當原版節奏證據。
4. **真格式 adapter 最後先做**：等格式規格核實（有樣本、有對照、有陰性測試）先實作
   `FezM009M010Adapter`，並加「未知版本/損壞檔要明確報錯」嘅測試，唔好靜默猜。
5. **主遊戲整合時機**：等 M002-B 之後角色資產真係入遊戲，先考慮將呢個工具嘅
   weight/骨架檢查抽成主遊戲 dev-only debug 面板；而家保持獨立，避免拖慢主遊戲。

## 限制（已知）

- `.gltf` 只支援內嵌（data-URI）buffer/texture；引用外部 `.bin`/貼圖檔嘅 `.gltf`
  因為瀏覽器只揀到單一檔案，解析唔到同目錄檔案——請用 GLB。
- 手動旋轉只做本地旋轉（X/Y/Z Euler 滑桿），冇 IK、冇平移/縮放編輯、冇 gizmo 拖曳。
- Weight 視覺化用頂點色（`MeshBasicMaterial`），會覆蓋原本材質顯示；取消勾選即還原。
  原本有 vertex color 嘅模型，開過 weight 顯示之後嗰層顏色會被覆寫（重新載入即回復）。
- 多個 Skin 嘅模型：骨骼清單以第一個 Skin 嘅骨序為主再補其他骨；weight 統計逐個
  SkinnedMesh 按各自 skeleton 索引計算。
- 動畫播放時手動滑桿會被動畫覆寫，所以手動調整會自動暫停；撳 ▶ 繼續即跟返動畫姿勢。
- 未做：骨骼改名/匯出、pose 儲存、clip 剪輯、兩模型對比、FBX 等其他格式。

## 專案結構

```
index.html                  頁面骨架（三欄 UI + timeline）
src/main.ts                 場景、載入、樹狀圖、weight 顯示、動畫控制
src/style.css               介面樣式
src/adapters/               ModelAdapter interface + glTF 實作 + FEZ 佔位 + registry
src/lib/analysis.ts         純函數：bone tree、weight 色階/統計（有單元測試）
scripts/generate_test_glb.py  程序生成測試 rig GLB（15 骨、3 條測試 clip）
public/models/              測試 GLB
docs/screenshot-demo.png    展示截圖（?demo=1）
docs/TEST_REPORT.md         功能測試結果
REPORT.md                   MUSE-04 交付報告
```

## Public archive (2026-12-16)

This repository is a public archive of the MUSE-04 tool, published for
independent review. No open-source licence is granted for this
repository's own code; all rights are reserved unless a licence is
added later (see `docs/ATTRIBUTION.md` for third-party dependencies).

Binary files are NOT UPLOADED in the archive push — the demo screenshot
(`docs/screenshot-demo.png`, linked above) and the procedural test rig
(`public/models/test-rig-procedural.glb`) are excluded; see the
inventory with sizes and SHA-256 hashes in `docs/EVIDENCE.md`. After
cloning, regenerate the test rig before using the built-in test model:

```powershell
python scripts/generate_test_glb.py
```

Setup and tests (Node.js 20+):

```powershell
npm install
npm run dev
npm test
npm run build
```

Archive documentation: `CHANGELOG.md`, `docs/ARCHITECTURE.md`,
`docs/LIMITATIONS-AND-UNTESTED.md`, `docs/ATTRIBUTION.md`,
`docs/IMPLEMENTATION-REPORT.md`, `docs/EVIDENCE.md`,
`docs/TEST-RESULTS-ARCHIVE.md`.
