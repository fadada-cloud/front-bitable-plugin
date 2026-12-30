<template>
  <div class="token-entry">
    <div class="card">
      <div class="card-title">
        <span class="required-mark" aria-hidden="true">*</span>
        <span>{{ modify ? '修改授权码' : '授权码' }}</span>
        <button type="button" class="guide-link" @click="showGuide = true">如何获取授权码？</button>
      </div>

      <div class="field" :class="{ error: tokenError }">
        <input
          class="input"
          type="password"
          autocomplete="new-password"
          placeholder="请输入本表格的授权码"
          aria-label="本表格的授权码"
          :aria-invalid="tokenError ? 'true' : 'false'"
          :aria-describedby="tokenError ? 'token-error' : undefined"
          :disabled="saving"
          v-model="token"
          @input="tokenError = false"
          @keyup.enter="handleSave"
        />
        <div id="token-error" class="error-text" role="alert" v-if="tokenError">
          授权码无效或已过期，请检查后重新输入
        </div>
        <div class="error-box" role="alert" v-else-if="genericError">{{ genericError }}</div>
      </div>
      <button
        class="primary-btn"
        :disabled="!token || !appToken || !tableId || saving"
        @click="handleSave"
      >
        {{ saving ? '正在验证…' : tokenError ? '重新保存' : '保存并验证' }}
      </button>
    </div>
    <div class="edit-action" v-if="modify">
      <button type="button" class="text-btn" :disabled="saving" @click="emit('cancelModify')">返回配置规则</button>
    </div>
    <div v-if="showGuide" class="guide-modal" role="dialog" aria-modal="true" aria-label="如何获取授权码">
      <button type="button" class="guide-backdrop" aria-label="关闭获取授权码指引" @click="showGuide = false"></button>
      <div class="guide-dialog">
        <button type="button" class="guide-close" aria-label="关闭获取授权码指引" @click="showGuide = false">×</button>
        <img class="guide-full-image" :src="guideImage" alt="简单三步获取多维表格授权码" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { saveToken, isTokenInvalidCode, isBindNotExistCode } from '../api';
import guideImage from '../assets/bitable-token-guide.png';

/**
 * ②待填授权码态（PRD §16.1 / UX-DR5）：
 * - 密码输入（不出现 PersonalBaseToken 术语）+ 获取指引 + 安全告知；
 * - 「保存并验证」→ core 即时验活：成功后 emit('saved', ruleConfigured) 由上层分流 ③/✓ 态；
 * - TOKEN_INVALID → 红框「授权码无效或已过期」+「重新保存」；BIND_NOT_EXIST → emit('unbound') 回①态；
 * - 授权码仅组件态、不持久化、不回显（输入框 password，页面刷新即失忆）。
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
  /**
   * 修改授权码模式（✓态「修改授权码」入口进入）：标题与文案切换，交互不变
   */
  modify: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['saved', 'unbound', 'cancelModify']);

const token = ref('');
const showGuide = ref(false);
const saving = ref(false);
const tokenError = ref(false);
const genericError = ref('');

async function handleSave() {
  if (!token.value || saving.value) {
    return;
  }
  saving.value = true;
  tokenError.value = false;
  genericError.value = '';
  try {
    const ruleConfigured = await saveToken(props.appToken, props.tableId, token.value);
    // 验证通过即失忆：授权码不留组件态，页面也不回显
    token.value = '';
    emit('saved', ruleConfigured);
  } catch (e) {
    if (e && isTokenInvalidCode(e.code)) {
      tokenError.value = true;
    } else if (e && isBindNotExistCode(e.code)) {
      genericError.value = '当前表格尚未绑定应用，请先完成绑定';
      emit('unbound');
    } else {
      genericError.value = (e && e.message) || '保存失败，请稍后重试';
    }
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.token-entry {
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
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 16px;
  font-size: 14px;
  line-height: 22px;
  font-weight: 600;
  color: var(--color-text-t5);
}

.required-mark {
  color: var(--color-error-r1);
}

.guide-link {
  margin-left: 8px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-brand-b1);
  font-size: 14px;
  font-weight: 400;
  cursor: pointer;
}

.guide-link:hover {
  color: var(--color-brand-b3);
}

.guide-link:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.field {
  margin-bottom: 16px;
}

.input {
  width: 100%;
  height: 32px;
  box-sizing: border-box;
  padding: 0 12px;
  border: 1px solid #d4d4d4;
  border-radius: 4px;
  background: var(--color-fill-f1);
  font-size: 14px;
  line-height: 32px;
  color: var(--color-text-t5);
  outline: none;
}

.input::placeholder {
  color: var(--color-text-t3);
}

.input:hover:not(:disabled) {
  border-color: var(--color-text-t3);
}

.input:focus-visible {
  border-color: var(--color-brand-b1);
}

.input:disabled {
  color: var(--color-text-t2);
  background: var(--color-fill-f2);
  cursor: not-allowed;
}

.field.error .input,
.field.error .input:focus-visible {
  border-color: var(--color-error-r1);
}

.error-text {
  margin-top: 8px;
  color: var(--color-error-r1);
  font-size: 12px;
  line-height: 20px;
}

.error-box {
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 4px;
  background: var(--color-warning-y5);
  color: var(--color-text-t4);
  font-size: 12px;
  line-height: 20px;
}

.guide-modal {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.guide-backdrop {
  position: absolute;
  inset: 0;
  border: none;
  background: rgba(38, 38, 38, 0.45);
  cursor: default;
}

.guide-dialog {
  position: relative;
  box-sizing: border-box;
  width: 788px;
  max-width: 100%;
  max-height: calc(100vh - 48px);
  padding: 16px;
  overflow-y: auto;
  border-radius: 4px;
  background: var(--color-fill-f1);
  box-shadow: 0 8px 16px rgba(38, 38, 38, 0.12);
}

.guide-close {
  position: absolute;
  top: 8px;
  right: 16px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--color-text-t3);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}

.guide-close:hover {
  background: var(--color-fill-f2);
  color: var(--color-text-t5);
}

.guide-close:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.guide-full-image {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 4px;
}




.primary-btn {
  width: 100%;
  height: 40px;
  padding: 8px 22px;
  background-color: var(--color-brand-b1);
  border: 1px solid transparent;
  border-radius: 4px;
  color: var(--color-text-t1);
  font-size: 14px;
  cursor: pointer;
}

.primary-btn:hover:not(:disabled) {
  background-color: var(--color-brand-b3);
}

.primary-btn:active:not(:disabled) {
  background-color: var(--color-brand-b2);
}

.primary-btn:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.primary-btn:disabled {
  background-color: var(--color-brand-b4);
  cursor: not-allowed;
}
.edit-action {
  display: flex;
  justify-content: center;
  margin: 0 0 8px;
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

.text-btn:hover:not(:disabled) {
  color: var(--color-brand-b1);
}

.text-btn:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.text-btn:disabled {
  color: var(--color-text-t2);
  cursor: not-allowed;
}
</style>
