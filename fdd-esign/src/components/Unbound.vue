<template>
  <div class="unbound">
    <div class="bind-card">
      <div class="card-title">安装并绑定</div>
      <div class="card-desc">请先安装「法大大电子签」飞书应用；安装生效后完成本表格绑定，之后即可一键发起电子签署，签署状态与文件自动回写。绑定将授权应用：</div>
      <ul class="permission-list">
        <li v-for="permission in permissions" :key="permission">
          <svg class="permission-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5.5 12.5 4.5 4.5L18.5 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>{{ permission }}</span>
        </li>
      </ul>
    </div>

    <div v-if="installPending" class="install-pending">
      <svg class="info-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6" />
        <path d="M12 11v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="12" cy="7.75" r="1.15" fill="currentColor" />
      </svg>
      <span>已打开飞书应用市场，请完成安装；安装生效后点击下面的「已安装，去绑定」继续。</span>
    </div>

    <div class="action-group">
      <button
        class="primary-btn"
        :disabled="!appToken || !tableId || loading"
        @click="$emit('bind')"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 13.8a3.6 3.6 0 0 0 5.4.4l2.4-2.4a3.6 3.6 0 0 0-5.1-5.1l-1.2 1.2M14 10.2a3.6 3.6 0 0 0-5.4-.4l-2.4 2.4a3.6 3.6 0 0 0 5.1 5.1l1.2-1.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        安装并绑定
      </button>

    </div>


    <div class="install-tip">
      <svg class="info-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6" />
        <path d="M12 11v6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        <circle cx="12" cy="7.75" r="1.15" fill="currentColor" />
      </svg>
      <div>
        <div class="install-tip-title">安装说明</div>
        <div class="install-tip-text">若当前企业尚未安装应用，请先点击「安装并绑定」并在弹窗中选择「去安装」，随后在飞书应用市场搜索「法大大电子签」完成安装；安装生效后返回本页继续绑定。</div>
      </div>
    </div>

  </div>
</template>

<script setup>
/**
 * ①未绑定态（UX-DR5）：
 * 标题「法大大电子签」由外层承载，本组件展示安装并绑定卡片。
 * 主操作「已安装，去绑定」先弹确认：已安装继续 OAuth，未安装去飞书应用市场。
 */
defineProps({
  appToken: {
    type: String,
    default: ''
  },
  tableId: {
    type: String,
    default: ''
  },
  loading: {
    type: Boolean,
    default: false
  },
  installPending: {
    type: Boolean,
    default: false
  }
});

defineEmits(['bind']);

const permissions = ['读取企业信息', '发起电子签署', '读写本多维表格数据'];
</script>

<style scoped>
.unbound {
  padding: 0 16px 16px;
}

.bind-card {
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

.permission-list {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  font-size: 14px;
  line-height: 22px;
  color: var(--color-text-t4);
}

.permission-list li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px 0;
}

.permission-icon {
  flex-shrink: 0;
  margin-top: 4px;
  color: var(--color-brand-b1);
}

.install-pending {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
  padding: 12px;
  border-radius: 4px;
  background: var(--color-brand-b5);
  color: var(--color-brand-b2);
  font-size: 12px;
  line-height: 20px;
}

.action-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  padding: 8px 22px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  background-color: var(--color-brand-b1);
  border: 1px solid transparent;
  color: var(--color-text-t1);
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


.install-tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 8px;
  padding: 12px;
  border-radius: 4px;
  background: #f8f8f8;
  color: var(--color-text-t4);
  font-size: 12px;
  line-height: 20px;
}

.install-tip-title {
  margin-bottom: 4px;
  color: var(--color-text-t5);
  font-weight: 600;
}

.install-tip-text {
  color: var(--color-text-t4);
}

.info-icon {
  flex-shrink: 0;
  margin-top: 3px;
}
</style>
