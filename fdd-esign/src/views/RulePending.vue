<template>
  <div class="rule-pending">
    <div class="card">
      <div class="card-title">最后一步：配置签署规则</div>
      <div class="card-desc">
        前往自动化助手，在规则配置页完成签署模板与字段映射配置。当前表格信息已自动带入，无需手填；回写无需配置，系统列由服务端自动创建。
      </div>
    </div>
    <button class="primary-btn" @click="goRuleConfig">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9h-.2a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 8a1.7 1.7 0 0 0-.4-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 16 3.7a1.7 1.7 0 0 0 1.9-.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1.1Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
      </svg>
      前往配置规则
    </button>
    <div class="back-action">
      <button class="text-btn" @click="$emit('back')">返回修改授权码</button>
    </div>
  </div>
</template>

<script setup>
import { openRulePage } from '../api';

/**
 * ③待配置规则态（PRD §16.1 / UX-DR5）：
 * 「前往配置规则」打开规则配置页（深链见 api.js SAAS_RULE_URL，Story 1.4 定稿时
 * 仅改 URL 构造；query 预带 appToken/tableId 无害透传、自动带入免手填）；
 * 「返回修改授权码」回②态。
 */
const props = defineProps({
  appToken: {
    type: String,
    default: ''
  },
  tableId: {
    type: String,
    default: ''
  },
  tableName: {
    type: String,
    default: ''
  },
  ruleId: {
    type: [String, Number],
    default: ''
  }
});

defineEmits(['back']);



function goRuleConfig() {
  openRulePage(props.appToken, props.tableId, props.tableName, props.ruleId);
}
</script>

<style scoped>
.rule-pending {
  padding: 0 16px 16px;
}

.card {
  padding: 16px;
  margin-bottom: 12px;
  background-color: var(--color-fill-f1);
  border: 1px solid var(--color-line-l1);
  border-radius: 4px;
}

.card-title {
  margin-bottom: 8px;
  font-size: 14px;
  line-height: 22px;
  font-weight: 600;
  color: var(--color-text-t5);
}

.card-desc {
  font-size: 14px;
  line-height: 22px;
  color: var(--color-text-t4);
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 8px 22px;
  border: 1px solid transparent;
  border-radius: 4px;
  background-color: var(--color-brand-b1);
  color: var(--color-text-t1);
  font-size: 14px;
  cursor: pointer;
}

.primary-btn:hover {
  background-color: var(--color-brand-b3);
}

.primary-btn:active {
  background-color: var(--color-brand-b2);
}

.primary-btn:focus-visible,
.text-btn:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.back-action {
  display: flex;
  justify-content: center;
  margin-top: 8px;
}

.text-btn {
  height: 32px;
  padding: 5px 16px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--color-text-t4);
  font-size: 14px;
  cursor: pointer;
}

.text-btn:hover {
  color: var(--color-brand-b1);
}

.text-btn:active {
  color: var(--color-brand-b2);
}
</style>
