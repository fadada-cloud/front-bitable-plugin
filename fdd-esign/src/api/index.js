import { bitable } from '@lark-base-open/js-sdk';

/**
 * 自有服务域名：构建时经 webpack DefinePlugin 注入（见 webpack.config.js）。
 * 插件上架插件中心后由飞书官方托管（location.origin 为飞书域名），所有自有服务地址
 * 一律用注入域名，不再做运行时推导；一份产物对应一个环境。
 */
const FDD_ORIGIN = process.env.FDD_ORIGIN;
/**
 * BFF 匿名状态接口地址（跨域直连）：边栏插件无服务器域名白名单限制，
 * BFF 侧已按 Origin 反射放行 CORS，无需额外配置
 */
const BFF_BASE_URL = `${FDD_ORIGIN}/open-feishu/proxy/api`;
/**
 * 三方应用 H5 绑定确认页（query 带 appToken/tableId）
 */
const SAAS_BIND_URL = `${FDD_ORIGIN}/open-feishu/h5/bitable-bind`;
/**
 * 桥页来源 origin：postMessage 接收校验用（桥页部署在自有域名，与飞书托管的面板恒为跨域，
 * 不能再用 event.origin === location.origin 的同域假设）
 */const BIND_ORIGIN = new URL(SAAS_BIND_URL).origin;
/**
 * 飞书应用市场首页：不直达具体应用，让用户自行搜索应用名称安装
 */
const FEISHU_APP_MARKET_URL = 'https://app.feishu.cn/';
/**
 * 「前往配置规则」深链：front-saas-admin 既有自动化助手规则创建页（Story 1.4 定稿口径），
 * query 带 appToken/tableId 供触发器表单预填（表格标识，非凭证，可手改）
 */
const SAAS_RULE_URL = `${FDD_ORIGIN}/work/admin/automated-assistant/create`;

/**
 * 状态查询超时（毫秒）：超时后调用方降级为「查询失败可重试」，避免按钮永久禁用
 */
const QUERY_TIMEOUT_MS = 8000;

/**
 * 保存超时（毫秒）：须大于 core 飞书验活外呼超时（≥30s，探针约束④）+
 * BFF/core 链路余量，否则前端先报失败而后端实际保存成功，产生状态错乱与重复提交
 */
const SAVE_TIMEOUT_MS = 35000;

/**
 * core 错误码（BFF 透传）：码值 = '1' + serviceCode + 序号（core ResultCodeEnums 枚举序号
 * BITABLE_TOKEN_INVALID=38 / BITABLE_TOKEN_BIND_NOT_EXIST=39）。serviceCode 由各环境
 * Apollo 注入（dev 共享命名空间实测为 000，代码默认 170），故前端按序号后缀匹配而非全字面量：
 * - TOKEN_INVALID：验活失败（鉴权错误/超时/5xx 统一口径）→ TokenEntry 红框「授权码无效或已过期」
 * - BIND_NOT_EXIST：表格未绑定 → 插件提示并回①态引导重新绑定
 */
const TOKEN_INVALID_SEQ = '38';
const BIND_NOT_EXIST_SEQ = '39';

/**
 * 是否授权码验活失败码（形如 1{serviceCode}38）
 */
export function isTokenInvalidCode(code) {
  return typeof code === 'string' && code.length > 3 && code.endsWith(TOKEN_INVALID_SEQ);
}

/**
 * 是否表格未绑定码（形如 1{serviceCode}39）
 */
export function isBindNotExistCode(code) {
  return typeof code === 'string' && code.length > 3 && code.endsWith(BIND_NOT_EXIST_SEQ);
}

/**
 * BFF 成功码（com.fadada.common.core.model.resp.Result 约定，dev 实测 '000000'）。
 * 成功响应才解析 data；业务错误码原样抛给调用方分流。
 */
const BFF_SUCCESS_CODE = '000000';

/**
 * 获取插件所在的表格上下文。
 * 数据表名一并取回（规则创建页深链透传，规则列表「审批模板名称」列显示用）：
 * 取不到时降级空串不阻断——深链不带表名，规则照常创建（仅列表该列不显示表格名，行为同现状）。
 * @returns {Promise<{appToken: string, tableId: string, tableName: string} | null>}
 *          未在多维表格中打开（拿不到 baseId/tableId）时返回 null
 */
export async function getSelection() {
  try {
    const selection = await bitable.base.getSelection();
    if (!selection || !selection.baseId) {
      return null;
    }
    return {
      appToken: selection.baseId,
      tableId: selection.tableId || '',
      tableName: await getTableNameQuietly(selection.tableId)
    };
  } catch (e) {
    console.error('获取多维表格上下文失败', e);
    return null;
  }
}

/**
 * 按数据表 ID 取表名（仅展示用途，任何失败一律降级空串）
 */
async function getTableNameQuietly(tableId) {
  if (!tableId) {
    return '';
  }
  try {
    const meta = await bitable.base.getTableMetaById(tableId);
    return (meta && meta.name) || '';
  } catch (e) {
    return '';
  }
}

/**
 * 匿名查询绑定与配置状态（bound / tokenConfigured / ruleConfigured / ruleId，无任何企业信息）。
 * 带 8 秒超时（AbortController）：BFF 网络挂起时按钮不能永久禁用，超时后可重试。
 * @param {string} appToken
 * @param {string} tableId
 * @returns {Promise<{bound: boolean, tokenConfigured: boolean, ruleConfigured: boolean, ruleId: string|number|null}>}
 *          接口异常时抛错，由调用方降级为未绑定并提示重试
 */
export async function queryConfigStatus(appToken, tableId) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), QUERY_TIMEOUT_MS);
  try {
    const query = `appToken=${encodeURIComponent(appToken)}&tableId=${encodeURIComponent(tableId || '')}`;
    const resp = await fetch(
      `${BFF_BASE_URL}/bitable/bind/status?${query}`,
      { signal: controller.signal }
    );
    if (!resp.ok) {
      throw new Error(`status http ${resp.status}`);
    }
    const result = await resp.json();
    // fadada Result 约定：code === '000000' 为成功（BFF 实测，见 BFF_SUCCESS_CODE）
    if (result.code !== BFF_SUCCESS_CODE) {
      throw new Error(result.message || 'config status query failed');
    }
    const data = result.data || {};
    return {
      bound: !!data.bound,
      tokenConfigured: !!data.tokenConfigured,
      ruleConfigured: !!data.ruleConfigured,
      ruleId: data.ruleId || null
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * 保存并验证表格授权码（POST body 携 token——授权码绝不进 URL / 日志，NFR-2；
 * 超时 35s，须覆盖 core ≥30s 的飞书验活外呼，见 SAVE_TIMEOUT_MS）。
 * @param {string} appToken
 * @param {string} tableId
 * @param {string} token 授权码明文（仅进 POST body，页面不持久化、不回显）
 * @returns {Promise<boolean>} ruleConfigured（true 插件进✓态，false 进③态）
 * @throws {{code: string, message: string, aborted: boolean}} 业务失败（含 TOKEN_INVALID /
 *         BIND_NOT_EXIST 等码）；超时中断抛 aborted=true 的错误对象
 */
export async function saveToken(appToken, tableId, token) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SAVE_TIMEOUT_MS);
  try {
    const resp = await fetch(
      `${BFF_BASE_URL}/bitable/token/save`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appToken, tableId, token }),
        signal: controller.signal
      }
    );
    if (!resp.ok) {
      throw new Error(`token save http ${resp.status}`);
    }
    const result = await resp.json();
    if (result.code !== BFF_SUCCESS_CODE) {
      // 业务错误码透传给调用方：TOKEN_INVALID → 红框；BIND_NOT_EXIST → 回①态引导
      const err = new Error(result.message || 'token save failed');
      err.code = result.code;
      throw err;
    }
    return !!(result.data && result.data.ruleConfigured);
  } catch (e) {
    // 超时中断标记：调用方按「验证超时」文案提示，与「保存失败」区分
    if (e.name === 'AbortError') {
      const err = new Error('验证超时，请重试');
      err.aborted = true;
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * 「安装并绑定」：独立页签（_blank）打开三方应用 H5 授权桥页（query 带表格标识与
 * 面板 origin，均非凭证）。企业授权复用三方应用既有 OAuth 登录态，本插件不承载登录。
 * 页签在授权完成后自动执行绑定；面板由飞书托管，无会话 Cookie，
 * 登录态接口不可直调，因此绑定请求始终由一方授权页签执行。
 * @param {string} appToken
 * @param {string} tableId
 * @returns {Window|null} 授权页签引用（供后续向页签发送绑定命令；弹窗被拦截时为 null）
 */
export function openAuthTab(appToken, tableId) {
  // forceReauth=1：授权页签必须清掉主域残留 token 后重新 OAuth。
  // 面板与页签跨域，页签侧由路由守卫消费该参数清 token，否则会串到上一家企业。
  const url = `${SAAS_BIND_URL}?appToken=${encodeURIComponent(appToken)}&tableId=${encodeURIComponent(tableId)}&panelOrigin=${encodeURIComponent(location.origin)}&forceReauth=1&t=${Date.now()}`;
  return window.open(url, '_blank');
}

/**
 * 「安装应用」：新标签打开飞书应用市场首页，由用户自行搜索应用名称安装。
 * 应用市场没有安装后回跳参数，安装生效后由用户在面板点「已安装，去绑定」继续。
 * @returns {Window|null} 安装页签引用（弹窗被拦截时为 null）
 */
export function openAppMarketTab() {
  return window.open(FEISHU_APP_MARKET_URL, '_blank');
}

/**
 * 监听授权页签代理绑定的执行结果。
 * 页签在 OAuth 完成后自动调用登录态绑定接口，经 postMessage 回传
 * {type:'bitable-bind-result', success, message}；桥页部署在自有域名，与飞书托管的面板
 * 跨域，来源校验须比对注入的桥页域名（BIND_ORIGIN）而非 location.origin。
 * @param {(payload: {type: string, success: boolean, message: string}) => void} onResult 绑定结果回调
 * @returns {() => void} removeListener
 */
export function watchProxyBindResult(onResult) {
  const handler = (event) => {
    if (event.origin !== BIND_ORIGIN) {
      return;
    }
    if (event.data && event.data.type === 'bitable-bind-result') {
      onResult(event.data);
    }
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

/**
 * 监听授权桥页回传的授权凭证与企业名。
 * 桥页 OAuth 完成后经 window.opener.postMessage 发送
 * {type:'bitable-auth-success', token, corpName}；来源校验同上比对 BIND_ORIGIN。
 * 面板收到后仅展示自动绑定进度，不直调登录态接口，绑定请求由授权页签执行。
 * 返回解除监听函数，供组件卸载时清理。
 * @param {(payload: {type: string, token: string, corpName?: string}) => void} onSuccess 收到合法授权凭证的回调
 * @returns {() => void} removeListener
 */
export function watchAuthResult(onSuccess) {
  const handler = (event) => {
    if (event.origin !== BIND_ORIGIN) {
      return;
    }
    if (event.data && event.data.type === 'bitable-auth-success' && event.data.token) {
      onSuccess(event.data);
    }
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

/**
 * 监听绑定弹窗回传的绑定结果消息。
 * H5 绑定页绑定成功后经 window.opener.postMessage 发送 {type:'bitable-bind-success'}；
 * 本方法校验来源 origin（须为绑定页域名）后回调，由面板触发状态重查。
 * 返回解除监听函数，供组件卸载时清理。
 * @param {(payload: {type: string}) => void} onSuccess 收到合法绑定成功消息的回调
 * @returns {() => void} removeListener
 */
export function watchBindResult(onSuccess) {
  const handler = (event) => {
    if (event.origin !== BIND_ORIGIN) {
      return;
    }
    if (event.data && event.data.type === 'bitable-bind-success') {
      onSuccess(event.data);
    }
  };
  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}

/**
 * 「前往配置规则」：新窗口打开 front-saas-admin 既有自动化助手规则创建页（Story 1.4 定稿口径）。
 * query 带 appToken/tableId 供「飞书多维表格」触发器表单预填（表格标识，非凭证，可手改）；
 * tableName 供规则列表「审批模板名称」列显示表格名（后端保存链路写入展示行），非凭证、可缺省。
 * @param {string} appToken
 * @param {string} tableId
 * @param {string} tableName 数据表名（取不到时传空串，深链不携带）
 * @param {string|number|null} ruleId 已有规则 ID；传入时进入编辑，否则进入新建
 */
export function openRulePage(appToken, tableId, tableName, ruleId = null) {
  if (ruleId) {
    window.open(`${SAAS_RULE_URL}?ruleId=${encodeURIComponent(ruleId)}&source=feishu-bitable`, '_blank');
    return;
  }
  const params = `appToken=${encodeURIComponent(appToken)}&tableId=${encodeURIComponent(tableId)}&source=feishu-bitable`;
  const url = tableName
    ? `${SAAS_RULE_URL}?${params}&tableName=${encodeURIComponent(tableName)}`
    : `${SAAS_RULE_URL}?${params}`;
  window.open(url, '_blank');
}
