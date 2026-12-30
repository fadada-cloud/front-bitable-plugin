# 法大大电子签 · 飞书多维表格插件（记录视图）

从 `front-saas-feishu` 的多维表格插件面板抽取，改造为飞书官方托管的多维表格插件（opdev 框架），用于上架飞书插件中心（商店应用）。设计文档见 `front-saas-feishu/docs/plans/2026-12-18-feishu-bitable-plugin-extract-design.md`。

## 目录结构

```
front-bitable-plugin/
├─ app.json                 # appId：飞书开发者后台「凭证与基础信息」中的 App ID
└─ fdd-esign/               # 插件目录（opdev 约定：app.json 与执行目录同层）
   ├─ block.json            # blockTypeID：多维表格插件（记录视图）能力的 BlockTypeID
   ├─ index.html
   ├─ package.json
   ├─ webpack.config.js     # 含域名注入（FDD_ORIGIN）与飞书调试中间件
   └─ src/
      ├─ main.js            # Vue 挂载入口
      ├─ App.vue            # 面板主视图（三态向导 + 错误态）
      ├─ components/        # Stepper / Unbound
      ├─ views/             # TokenEntry / RulePending / Done
      ├─ api/index.js       # BFF 匿名接口 + postMessage 桥接 + 深链
      ├─ utils/             # confirmDialog（轻量确认弹窗，替代 vant）
      └─ assets/            # 迁移自主工程的静态资源
```

## 待填配置项（阻塞上传）

| 文件 | 字段 | 来源 |
|---|---|---|
| `app.json` | `appId` | 开发者后台创建商店应用后的 App ID |
| `fdd-esign/block.json` | `blockTypeID` | 添加「多维表格插件-记录视图」能力后的 BlockTypeID |
| `fdd-esign/block.json` | `url` | 本地调试用的多维表格文档链接 |

其余联调期待确认项：飞书插件托管域名（影响 BFF CORS 白名单）。

## 环境与构建

插件由飞书托管，自有服务地址一律构建时注入（不可运行时推导）：

```bash
npm install

# 本地调试（默认 FDD_ORIGIN=https://dev-cloud.fadada.com）
npm run start

# 构建（生产，NODE_ENV=production 由 cross-env 设置，勿只用 --mode production）
FDD_ORIGIN=https://cloud.fadada.com npm run build

# 上传（已登录 opdev；-t Block 必带，版本号递增，如 0.0.1）
FDD_ORIGIN=https://cloud.fadada.com opdev upload ./dist -t Block -v 0.0.1 -d "描述"
```

## 上传产物约定（踩坑记录，源码分析得出）

- 构建时 `BitableAppWebpackPlugin` 在 `NODE_ENV=production` 下自动向 dist 生成两份清单：
  `project.config.json`（appid/projectname/blocks:["index"]，读取 `../app.json` 与本目录 `block.json`）
  和 `index.json`（blockTypeID + **blockRenderType: "offlineWeb"**）；
- 只用 `--mode production` 不设 `NODE_ENV` 时清单不会生成，且上传会报 `project.config.json is not found`；
- 不带 `blockRenderType: offlineWeb` 会被当作 block_dsl 上传，服务端编译必失败（`Compile failed`）；
- `opdev upload ./dist` 自动探测类型会失败（报 `Not allowed to upload`），必须显式 `-t Block`；
- 本地安装 `@lark-opdev/block-bitable-webpack-utils` 会连带装 `@lark-opdev/cli`，其 postinstall
  `recover-modules.js` 被 npm 拦截时依赖不完整（构建报 `Cannot find module '@bdeefe/...'`），
  需 `package.json` 声明 `allowScripts` 后重装（已配置）；

## 与主工程的差异（迁移改造点）

1. **域名注入**：`api/index.js` 中 `BFF_BASE_URL` / `SAAS_BIND_URL` / `SAAS_RULE_URL` 由 `location.origin` 推导改为 `process.env.FDD_ORIGIN` 注入；
2. **origin 白名单**：三处 postMessage 接收校验从 `event.origin === location.origin` 改为比对注入的桥页域名 `BIND_ORIGIN`；
3. **SDK 切换**：`@lark-base-open/js-sdk` → `@lark-opdev/block-bitable-api`（`getSelection` / `getTableMetaList` API 形态需联调核对）；
4. **弹窗自绘**：vant `DialogConfirm` → `utils/confirmDialog`（Promise 语义一致）；
5. **去掉 removeToken**：飞书托管域名是全新 origin，无历史 token 残留可清。

## 未上传、继续部署在自有服务器的部分

- `bitable-bind` 绑定桥页（front-saas-feishu，承载 OAuth 登录态与绑定请求）
- `bitable-launch` 发起签署页（front-saas-feishu）
- 自动化助手规则配置页（front-saas-admin）+ BFF / core 全套后端

## BFF 侧配套（联调前需完成）

`/open-feishu/proxy/api/bitable/bind/status` 与 `/bitable/token/save` 两个匿名接口：
开 CORS（`Access-Control-Allow-Origin` 配置飞书插件托管域名，不开 `*`），
并在飞书开发者后台「服务器域名白名单」配置 BFF 域名。
