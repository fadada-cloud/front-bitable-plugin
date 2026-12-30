<template>
  <div class="plugin-app">

    <!-- 步进器：绑定应用 → 授权码 → 配置规则，按当前态高亮/打勾（done 列表响应式） -->
    <Stepper :current-step="currentStep" :done="doneSteps" />

    <!-- 瞬时提示横幅：跨态切换的原因说明（如②态保存时发现未绑定被引导回①态） -->
    <div class="notice-bar" role="status" v-if="notice">{{ notice }}</div>

    <!-- 非表格上下文：getSelection 拿不到 baseId -->
    <div class="error-card" v-if="!selection">
      <div class="error-text">请在多维表格中打开本插件</div>
      <div class="error-desc">
        未获取到表格上下文（appToken），请从记录详情的插件入口重新打开。
      </div>
    </div>

    <template v-else>
      <!-- 状态查询失败：降级按未绑定展示并提示重试（不降级假值分流） -->
      <div class="error-card" v-if="queryFailed">
        <div class="error-text">配置状态查询失败</div>
        <div class="error-desc">已按未绑定展示，请稍后重试。</div>
        <button class="retry-btn" :disabled="loading" @click="init">重试</button>
      </div>
      <template v-else>
        <!-- ①态：未绑定 -->
        <Unbound
          v-if="view === 'unbound'"
          :app-token="appToken"
          :table-id="tableId"
          :loading="loading"
          :install-pending="installPending"
          @bind="handleBind"
        />
        <!-- ②态：待填授权码 / 修改授权码（modify 模式自✓态进入） -->
        <TokenEntry
          v-else-if="view === 'token'"
          :app-token="appToken"
          :table-id="tableId"
          :modify="modifyMode"
          @saved="handleTokenSaved"
          @unbound="handleTokenUnbound"
          @cancel-modify="handleCancelModify"
        />
        <!-- ③态：待配置规则（「返回修改授权码」：授权码已配置，进入修改模式） -->
        <RulePending
          v-else-if="view === 'rule'"
          :app-token="appToken"
          :table-id="tableId"
          :table-name="tableName"
          :rule-id="ruleId"
          @back="enterTokenView(true)"
        />
        <!-- ✓态：已配置完成 -->
        <Done
          v-else-if="view === 'done'"
          :app-token="appToken"
          :table-id="tableId"
          :table-name="tableName"
          :rule-id="ruleId"
          @edit-token="enterTokenView(true)"
          @rule-id-missing="handleRuleIdMissing"
        />

      </template>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import Stepper from './components/Stepper.vue';
import Unbound from './components/Unbound.vue';
import TokenEntry from './views/TokenEntry.vue';
import RulePending from './views/RulePending.vue';
import Done from './views/Done.vue';
import {
  getSelection,
  queryConfigStatus,
  openAuthTab,
  openAppMarketTab,
  watchAuthResult,
  watchBindResult,
  watchProxyBindResult
} from './api';
import { confirmDialog } from './utils/confirmDialog';


/**
 * ①unbound 未绑定 → 授权页签自动绑定 → ②token 待填授权码（含 TOKEN_INVALID
 * 红框重填）→ ③rule 待配置规则 → ✓done 已配置完成；保存后按 ruleConfigured 分流。
 */
const selection = ref(null);
const ruleId = ref(null);
/** view ∈ unbound | token | rule | done，初始 unbound，状态查询后分流 */
const view = ref('unbound');
/**
 * TokenEntry 修改模式：✓态「修改授权码」入口进入（仅文案差异）
 */
const modifyMode = ref(false);
const modifyReturnView = ref('rule');
const loading = ref(false);
const queryFailed = ref(false);
/** 已打开应用市场安装页，面板进入「安装中/待生效」提示态 */
const installPending = ref(false);
/**
 * 瞬时提示横幅：说明跨态切换原因，进入新状态或重新查询时清除
 */
const notice = ref('');
/** 授权后自动绑定的结果超时：页签关闭或无响应时恢复操作入口 */
let bindTimer = null;
let ruleStatusTimer = null;
const BIND_TIMEOUT_MS = 15000;
const RULE_STATUS_POLL_INTERVAL_MS = 5000;

const appToken = computed(() => (selection.value ? selection.value.appToken : ''));
const tableId = computed(() => (selection.value ? selection.value.tableId : ''));
// 数据表名（SDK 取回）：深链透传给规则创建页，规则列表「审批模板名称」列显示用
const tableName = computed(() => (selection.value ? selection.value.tableName : ''));

/**
 * 步进器状态：①态进行到「绑定应用」；②态绑定完成；③态授权码完成；✓态全勾
 */
const currentStep = computed(() => {
  switch (view.value) {
    case 'unbound':
      return 1;
    case 'token':
      return 2;
    default:
      return 3;
  }
});

const doneSteps = computed(() => {
  switch (view.value) {
    case 'unbound':
      return [];
    case 'token':
      return [1];
    case 'rule':
      return [1, 2];
    default:
      return [1, 2, 3];
  }
});

async function init() {
  loading.value = true;
  queryFailed.value = false;
  installPending.value = false;
  try {
    selection.value = await getSelection();
    if (!selection.value) {
      return;
    }
    try {
      const status = await queryConfigStatus(selection.value.appToken, selection.value.tableId);
      routeByStatus(status);
    } catch (e) {
      // 接口异常降级：按未绑定展示并提示重试
      view.value = 'unbound';
      modifyMode.value = false;
      notice.value = '';
      queryFailed.value = true;
    }
  } finally {
    loading.value = false;
  }
}

/**
 * 按服务端三布尔分流：bound=false →①；bound&&!tokenConfigured →②；
 * tokenConfigured&&!ruleConfigured →③；全配置 →✓。
 * modifyMode 仅由显式入口（✓态/③态「修改授权码」按钮）设置，与分流结果解耦
 */
function routeByStatus(status) {
  notice.value = '';
  modifyMode.value = false;
  ruleId.value = status.ruleId || null;
  if (!status.bound) {
    view.value = 'unbound';
    return;
  }
  if (!status.tokenConfigured) {
    view.value = 'token';
    return;
  }
  view.value = status.ruleConfigured ? 'done' : 'rule';
}

async function handleRuleIdMissing() {
  notice.value = '未获取到规则信息，正在重新查询…';
  await init();
  if (view.value === 'done' && !ruleId.value) {
    notice.value = '未获取到规则信息，请稍后重试';
  }
}

async function handleBind() {
  notice.value = '';
  try {
    await confirmDialog({
      title: '确认安装状态',
      message: '请确认已安装「法大大电子合同」应用；未安装请先安装，安装生效后再绑定。',
      confirmButtonText: '已安装，继续',
      cancelButtonText: '去安装'
    });
  } catch (e) {
    handleInstall();
    return;
  }
  openAuthTab(selection.value.appToken, selection.value.tableId);
}


function handleInstall() {
  notice.value = '';
  const tab = openAppMarketTab();
  if (!tab) {
    return;
  }
  installPending.value = true;
}


/** OAuth 完成后由授权页签自动绑定，面板仅展示进度并等待结果 */
function onAuthResult() {
  notice.value = '授权完成，正在绑定…';
  loading.value = true;
  clearTimeout(bindTimer);
  bindTimer = setTimeout(() => {
    loading.value = false;
    notice.value = '授权页签无响应或已关闭，请重新点击「安装并绑定」';
  }, BIND_TIMEOUT_MS);
}

/** 自动绑定成功后重查状态，直接进入第二步；失败则保留第一步供重新发起 */
function onProxyBindResult(payload) {
  clearTimeout(bindTimer);
  loading.value = false;
  if (payload.success) {
    notice.value = '绑定成功，请填写表格授权码';
    init();
  } else {
    view.value = 'unbound';
    notice.value = payload.message || '绑定失败，请在授权页签重试或重新点击「安装并绑定」';
  }
}

/**
 * 绑定弹窗回传成功：重查状态分流（预期进②态待填授权码），用户无需手动重试
 */
function onBindPopupMessage() {
  if (loading.value) {
    return;
  }
  init();
}

/**
 * 进入②态（modify=true 为「修改授权码」显式入口）
 */
function enterTokenView(modify) {
  notice.value = '';
  modifyReturnView.value = view.value === 'done' ? 'done' : 'rule';
  modifyMode.value = modify;
  view.value = 'token';
}

function handleCancelModify() {
  notice.value = '';
  modifyMode.value = false;
  view.value = modifyReturnView.value;
}

/**
 * 授权码保存成功后重查完整状态，同时取得已有启用规则或草稿的 ruleId。
 */
async function handleTokenSaved() {
  await init();
}

/**
 * ②态保存时发现未绑定：提示原因后回①态引导（TokenEntry 已同时展示错误条）
 */
function handleTokenUnbound() {
  notice.value = '当前表格尚未绑定应用，请先完成绑定';
  view.value = 'unbound';
}

function refreshRuleStatus() {
  if (view.value === 'rule' && !loading.value && !document.hidden) {
    init();
  }
}

function handleVisibilityChange() {
  if (!document.hidden) {
    refreshRuleStatus();
  }
}

// 授权页签 postMessage 监听（origin 校验在各 watch 内，比对注入的桥页域名）：
// 授权回传 → 展示自动绑定进度；绑定结果 → 成功重查状态；绑定成功（无面板 origin 的
// 兜底路径整页绑定完成的回传）→ 自动重查状态
let unwatchBindResult = () => {};
let unwatchAuthResult = () => {};
let unwatchProxyBindResult = () => {};

onMounted(() => {
  init();
  unwatchBindResult = watchBindResult(onBindPopupMessage);
  unwatchAuthResult = watchAuthResult(onAuthResult);
  unwatchProxyBindResult = watchProxyBindResult(onProxyBindResult);
  ruleStatusTimer = setInterval(refreshRuleStatus, RULE_STATUS_POLL_INTERVAL_MS);
  window.addEventListener('focus', refreshRuleStatus);
  document.addEventListener('visibilitychange', handleVisibilityChange);
});

onUnmounted(() => {
  clearTimeout(bindTimer);
  clearInterval(ruleStatusTimer);
  window.removeEventListener('focus', refreshRuleStatus);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  unwatchBindResult();
  unwatchAuthResult();
  unwatchProxyBindResult();
});
</script>

<!-- 迁自 front-saas-feishu bitable-plugin（原独立 vite 工程）：纯 px 设计，
     样式 token 全部在本组件 scoped 定义，不依赖宿主；勿改用 rem -->
<style scoped>
.plugin-app {
  --color-brand-b1: #276ef9;
  --color-brand-b2: #1f58c7;
  --color-brand-b3: #528bf9;
  --color-brand-b4: #88affc;
  --color-brand-b5: #f1f5ff;
  --color-text-t1: #fff;
  --color-text-t2: #bdbdbd;
  --color-text-t3: #929292;
  --color-text-t4: #595959;
  --color-text-t5: #262626;
  --color-line-l1: #e9e9e9;
  --color-fill-f1: #fff;
  --color-fill-f2: #f8f8f8;
  --color-success-g1: #1fac78;
  --color-success-g5: #e8f6f1;
  --color-warning-y1: #ffa710;
  --color-warning-y5: #fff3dd;
  --color-error-r1: #f85951;
  --color-error-r5: #feeeed;

  min-height: 100vh;
  padding-bottom: 24px;
  box-sizing: border-box;
  color: var(--color-text-t5);
  background-color: var(--color-fill-f1);
  font-family: 'PingFang SC', 'PingFang HK', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-size: 14px;
}



.notice-bar {
  margin: 12px 16px 0;
  padding: 8px 12px;
  background-color: var(--color-warning-y5);
  border: 1px solid var(--color-warning-y1);
  border-radius: 4px;
  font-size: 12px;
  line-height: 20px;
  color: var(--color-text-t4);
}

.error-card {
  margin: 16px;
  padding: 24px 16px;
  text-align: center;
  background-color: var(--color-fill-f1);
  border: 1px solid var(--color-line-l1);
  border-radius: 4px;
}

.error-text {
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
  color: var(--color-text-t5);
}

.error-desc {
  margin-top: 8px;
  font-size: 12px;
  line-height: 20px;
  color: var(--color-text-t3);
}

.retry-btn {
  height: 32px;
  margin-top: 16px;
  padding: 5px 16px;
  background-color: var(--color-brand-b1);
  border: 1px solid var(--color-brand-b1);
  border-radius: 4px;
  color: var(--color-text-t1);
  font-size: 14px;
  cursor: pointer;
}

.retry-btn:hover:not(:disabled) {
  background-color: var(--color-brand-b3);
  border-color: var(--color-brand-b3);
}

.retry-btn:active:not(:disabled) {
  background-color: var(--color-brand-b2);
  border-color: var(--color-brand-b2);
}

.retry-btn:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.retry-btn:disabled {
  background-color: var(--color-brand-b4);
  border-color: var(--color-brand-b4);
  cursor: not-allowed;
}
</style>
