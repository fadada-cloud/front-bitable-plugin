<template>
  <div class="confirm-overlay" role="dialog" aria-modal="true" :aria-label="title">
    <div class="confirm-dialog">
      <div class="confirm-title">{{ title }}</div>
      <div class="confirm-message">{{ message }}</div>
      <div class="confirm-footer">
        <button type="button" class="confirm-btn confirm-btn--cancel" @click="emit('cancel')">
          {{ cancelButtonText }}
        </button>
        <button type="button" class="confirm-btn confirm-btn--ok" @click="emit('confirm')">
          {{ confirmButtonText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
 * 确认弹窗视图层：样式按 FASC PC 范式（标题 16/600、正文 14/22、按钮 48px 高），
 * 对齐主工程 install-confirm-dialog 的 vant 覆盖样式口径
 */
defineProps({
  title: {
    type: String,
    default: '提示'
  },
  message: {
    type: String,
    default: ''
  },
  confirmButtonText: {
    type: String,
    default: '确认'
  },
  cancelButtonText: {
    type: String,
    default: '取消'
  }
});

const emit = defineEmits(['confirm', 'cancel']);
</script>

<style scoped>
.confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(38, 38, 38, 0.45);
}

.confirm-dialog {
  box-sizing: border-box;
  width: 320px;
  border-radius: 4px;
  background: #fff;
}

.confirm-title {
  padding: 24px 24px 0;
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
  color: #262626;
  text-align: center;
}

.confirm-message {
  padding: 16px 24px 24px;
  font-size: 14px;
  line-height: 22px;
  color: #595959;
  text-align: center;
}

.confirm-footer {
  display: flex;
  border-top: 1px solid #e9e9e9;
}

.confirm-btn {
  flex: 1;
  height: 48px;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 16px;
  cursor: pointer;
}

.confirm-btn--ok {
  color: #276ef9;
  border-left: 1px solid #e9e9e9;
  font-weight: 600;
}

.confirm-btn--cancel {
  color: #595959;
}

.confirm-btn:hover {
  background: #f8f8f8;
}

.confirm-btn:focus-visible {
  outline: 2px solid #88affc;
  outline-offset: -2px;
}
</style>
