<template>
  <div class="done">
    <div class="card">
      <div class="card-title">配置完成</div>
      <div class="ok-row" v-for="item in completedItems" :key="item">
        <span class="check-icon">
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5.5 12.5 4.5 4.5L18.5 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <span>{{ item }}</span>
      </div>
    </div>
    <div class="tip-card">
      <div class="tip-title">
        <span>还需设置表格编辑权限</span>
        <button type="button" class="tip-help" @click="showCollabGuide = true">
          <img :src="helpIcon" alt="" aria-hidden="true" />
          <span>帮助</span>
        </button>
      </div>
      <ul class="tip-list">
        <li>请在表格右上角「分享」，将企业的权限设为「可编辑」</li>
        <li>此权限用于签署完成后将「已签署文件」写回表格</li>
        <li>未设置时签署状态可正常回写，但已签署文件不会归档</li>
      </ul>
    </div>
    <button class="secondary-btn" @click="goViewConfig">
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9h-.2a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 8a1.7 1.7 0 0 0-.4-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 2.9-1.2V2a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 16 3.7a1.7 1.7 0 0 0 1.9-.4l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.6 1.1Z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" />
      </svg>
      查看 / 修改配置
    </button>
    <div class="edit-action">
      <button class="text-btn" @click="$emit('edit-token')">修改授权码</button>
    </div>

    <div v-if="showCollabGuide" class="guide-modal" role="dialog" aria-modal="true" aria-label="设置协作者编辑权限">
      <button type="button" class="guide-backdrop" aria-label="关闭设置图示" @click="showCollabGuide = false"></button>
      <div class="guide-dialog">
        <button type="button" class="guide-close" aria-label="关闭设置图示" @click="showCollabGuide = false">×</button>
        <img class="guide-full-image" :src="collabGuideImage" alt="将法大大电子签添加为可编辑协作者的操作示意" />
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * ✓已配置完成态（PRD §16.1 / UX-DR5）：四项 checklist + 日常使用提示 +
 * 「查看/修改配置」（规则配置页占位深链）+「修改授权码」（回②态修改模式，
 * 重填验证通过即时恢复，已配规则零改动）。
 */
import { ref } from 'vue';
import { openRulePage } from '../api';
import collabGuideImage from '../assets/bitable-collab-guide.svg';
import helpIcon from '../assets/help.svg';

const showCollabGuide = ref(false);

const completedItems = [
  '已绑定电子签应用',
  '授权码已保存',
  '签署规则已启用',
  '已在表格新增「签署状态/签署更新时间/已签署文件/操作」四列'
];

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

const emit = defineEmits(['edit-token', 'rule-id-missing']);

function goViewConfig() {
  if (!props.ruleId) {
    emit('rule-id-missing');
    return;
  }
  openRulePage(props.appToken, props.tableId, props.tableName, props.ruleId);
}
</script>

<style scoped>
.done {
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

.ok-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 0;
  color: var(--color-text-t5);
  font-size: 14px;
  line-height: 22px;
}

.ok-row + .ok-row {
  border-top: 1px solid var(--color-line-l1);
}

.check-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-top: 4px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--color-success-g5);
  color: var(--color-success-g1);
}

.tip-card {
  padding: 16px;
  margin-bottom: 12px;
  background-color: var(--color-warning-y5);
  border: 1px solid var(--color-warning-y1);
  border-radius: 4px;
}

.tip-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
  line-height: 22px;
  font-weight: 600;
  color: var(--color-text-t5);
}

.tip-help {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-brand-b1);
  font-size: 12px;
  font-weight: 400;
  cursor: pointer;
}

.tip-help img {
  display: block;
  width: 14px;
  height: 14px;
}

.tip-help:hover {
  color: var(--color-brand-b3);
}

.tip-help:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.tip-list {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 12px;
  line-height: 20px;
  color: var(--color-text-t4);
}

.tip-list li {
  position: relative;
  padding-left: 12px;
}

.tip-list li::before {
  content: '·';
  position: absolute;
  left: 0;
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
  color: var(--color-text-t5);
  background: var(--color-fill-f2);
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

.secondary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 8px 22px;
  border: 1px solid var(--color-brand-b1);
  border-radius: 4px;
  background: var(--color-fill-f1);
  color: var(--color-brand-b1);
  font-size: 14px;
  cursor: pointer;
}

.secondary-btn:hover {
  border-color: var(--color-brand-b3);
  color: var(--color-brand-b3);
}

.secondary-btn:active {
  border-color: var(--color-brand-b2);
  background: var(--color-brand-b5);
  color: var(--color-brand-b2);
}

.secondary-btn:focus-visible,
.text-btn:focus-visible {
  outline: 2px solid var(--color-brand-b4);
  outline-offset: 2px;
}

.edit-action {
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


</style>
