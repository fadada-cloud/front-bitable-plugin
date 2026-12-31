# 法大大电子签 · 飞书多维表格边栏插件

飞书多维表格「插件面板」中的法大大电子签插件，走**插件中心（边栏插件）**体系上架：插件由飞书官方托管部署（URL iframe 形态，基于 `@lark-base-open/js-sdk`），用户在多维表格右侧插件面板 / 插件市场安装使用。

源码迁移自 `front-saas-feishu` 的多维表格插件面板，设计文档见 `front-saas-feishu/docs/plans/2026-12-18-feishu-bitable-plugin-extract-design.md`。

## 功能形态（三步配置向导）

1. **绑定应用**：引导跳转应用市场安装三方应用，经绑定桥页（OAuth）完成企业与表格的绑定；
2. **授权码**：录入表格授权码并验活保存（仅经 POST body，不进 URL）；
3. **配置规则**：深链至规则配置页完成签署规则绑定，面板显示完成态。

面板匿名运行（无登录态），绑定鉴权由桥页 OAuth 与 BFF/core 收口。

## 目录结构

```
front-bitable-plugin/
├─ .gitignore
├─ README.md
├─ index.html
├─ package.json          # @lark-base-open/js-sdk + vue 3（须在仓库根目录，插件中心根目录执行 npm install && npm run build）
├─ package-lock.json
├─ webpack.config.js     # Vue SPA 构建，FDD_ORIGIN 域名注入
└─ src/
   ├─ main.js            # Vue 挂载入口
   ├─ App.vue            # 面板主视图（三态向导 + 错误态）
   ├─ components/        # Stepper / Unbound
   ├─ views/             # TokenEntry / RulePending / Done
   ├─ api/index.js       # js-sdk 封装 + BFF 匿名接口 + postMessage 桥接 + 深链
   ├─ utils/             # confirmDialog（自绘确认弹窗，不引组件库）
   └─ assets/            # 静态资源
```

## 环境与构建

插件由飞书官方托管构建（执行标准 `npm install && npm run build`，**不会携带自定义环境变量**），因此自有服务域名采用构建时注入：

- 默认值按构建模式区分：`npm run build`（NODE_ENV=production）→ 生产域名 `https://cloud.fadada.com`，官方托管构建直接产出生产指向；`npm run start` → dev 域名 `https://dev-cloud.fadada.com`；
- 显式传入 `FDD_ORIGIN` 时始终优先，用于其它环境的定制构建。

```bash
npm install

# 本地调试（8080 端口，devServer 带 CORS 头供飞书 iframe 跨域加载，默认指向 dev 域名）
npm run start

# 生产构建（官方托管场景即此命令，产物指向 cloud.fadada.com）
npm run build

# 定制环境构建（显式覆盖）
FDD_ORIGIN=https://dev-cloud.fadada.com npm run build
```

一份产物对应一个环境，不可运行时推导：上架后插件运行在飞书域名下，`location.origin` 不再是法大大域名。

## 本地调试

1. 启动 `npm run start`；
2. 打开多维表格 → 右侧插件面板 → 自定义插件 → 新增插件，URL 填 `http://localhost:8080`；
3. 插件面板以 iframe 加载本地页面，代码修改即时热更。

无需 opdev / debugPort 等调试参数（那是开放平台 Base Extensions 路线的方式，本工程不适用）。

## 上架（插件中心 / 边栏插件）

- 在飞书开发者中心创建插件，项目代码地址填本仓库；
- 官方托管部署（个人可见免审、公开可见需运营审核），构建采用默认命令，产物即生产指向；
- 上架前确认内网网关 CORS 白名单包含飞书域（见下节）。

## 自有部署部分（不上传插件中心）

以下页面与后端继续部署在法大大自有服务：

- `bitable-bind` 绑定桥页（front-saas-feishu，承载 OAuth 登录态与绑定请求）
- `bitable-launch` 发起签署页（front-saas-feishu）
- 自动化助手规则配置页（front-saas-admin）
- BFF（bff-feishu-service）/ core（core-feishu-service）全套后端

## 跨域（CORS）配套说明

插件面板（飞书域名）跨域直连 BFF 匿名接口（`/open-feishu/proxy/api/bitable/bind/status`、`/bitable/token/save` 等），CORS 由**内网网关统一应答**（`fasc-internal-gateway`，Apollo 配置前缀 `fasc.gateway.cors.*`）：

- `fasc.gateway.cors.allowed-origin-patterns` 须包含 `https://*.fadada.com`、飞书插件托管域（如 `https://*.feishu.cn`）；本地调试期另加 `http://localhost:8080`，上架后移除；
- BFF 应用层不配置 CORS（曾因网关不支持预检而设的应用层 CorsFilter 已移除，避免双层 `Access-Control-Allow-Origin` 重复导致浏览器拒绝）。

## 与主工程的差异（迁移改造点）

1. **域名注入**：`api/index.js` 中 `BFF_BASE_URL` / `SAAS_BIND_URL` / `SAAS_RULE_URL` 由 `location.origin` 推导改为 `process.env.FDD_ORIGIN` 构建时注入；
2. **origin 校验**：postMessage 接收校验从 `event.origin === location.origin` 改为比对注入的桥页域名 `BIND_ORIGIN`（面板与桥页恒为跨域）；
3. **弹窗自绘**：vant `DialogConfirm` → `utils/confirmDialog`（Promise 语义一致，不引入组件库依赖）；
4. **去掉 removeToken**：插件运行域是全新 origin，无历史 token 残留可清。
