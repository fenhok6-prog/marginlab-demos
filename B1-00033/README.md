# 拼花小铺

B1-00033 · Visual Coding 网站开发 · 电商店铺 · 专家　v1.0.0

一款按色批合箱的花砖店。顾客可以把同一片砖试铺成两种墙面，再按各房间净面积购买整箱。这里所有数量和订单均为本机演示数据。

![桌面选购界面](evidence/shop-1440.png)

## 直接打开

1. 下载仓库 ZIP 并完整解压，进入 **B1-00033**。请保留 inputs 与 reference 的相对位置。
2. 用桌面 Chrome 或 Edge 双击打开 **[reference/index.html](reference/index.html)**。可先断开网络。无需服务、构建、安装包、登录或真实支付。在 GitHub 网页上单击 HTML 只会看到源码。
3. 初始状态为蓝岸花窗 20 cm 第一批。玄关 24000 cm² 需要 5 箱，含运费 463 元。把面积改为 24001，第一批会差一箱。改选第二批即可购买 6 箱，534 元免运费。
4. 想看拼花效果，选潮汐，切换旋转拼花后再转向。想试合箱，在初始花色下分别套用前厅和壁龛并加入购物车。两间合计 12 片只需一箱。将壁龛改为第二批，合计从 107 元变为 196 元。核单后可展开「模拟库存变动」，试试暂时占用第二批。

## 题目结构

| 用途 | 路径 |
|---|---|
| 模拟委托初稿和两次业务调整 | [brief/commission.md](brief/commission.md) |
| 规则、商品表、三间房和六份原创矢量图 | [inputs/README.md](inputs/README.md) 和 [shop.js](inputs/shop.js) |
| 网页、样式、交互和独立算价逻辑 | [reference/](reference/) |
| 逐项是非判定和失败反例 | [rubric/checklist.md](rubric/checklist.md) |
| 可复跑实测和截图 | [evidence/README.md](evidence/README.md) |
| 来源、许可及文件校验 | [SOURCES.md](SOURCES.md) 和 [manifest.json](manifest.json) |

作答时仅发 brief 与 inputs。reference、rubric、测试和证据留给评估方。每个文件均在本目录，不依赖同仓库其他项目。

## 开发与复测

展示使用 HTML、CSS、原生 JavaScript、SVG。store.js 负责商品规格、向上取整、按款式规格色批归组、库存验证及订单快照。shop-ui.js 负责预览、房间编辑、核单与本机存储。前端和无界面测试共用同一算价模块。

在本目录执行 `node verify.cjs` 校验清单，再执行 `node test.cjs` 复核数值。只需要 Node.js 22 或更高版本，无需安装 npm 包。网页本身不使用 Node.js。可选的浏览器回归另需 Playwright 与 Chrome，步骤见 evidence。

## 边界

金额以分计，净面积单位为平方厘米。预览固定显示 4 × 4 的重复花纹，不据此估算裁切损耗。房间名仅用于分配用量，请填虚构名称。单机、单标签页使用，购物车与已确认订单写入当前浏览器的本地存储。相同文件路径和配置下刷新可复查。更改路径、清理站点数据或更换浏览器可能无法取回。存储权限受限时会显示提示，仅保留当页数据。重新体验请使用新的临时浏览器配置。没有真实库存、交易、物流或多终端同步。
