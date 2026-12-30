<template>
  <div class="stepper">
    <div
      v-for="(step, index) in steps"
      :key="step.label"
      :class="stepClass(index)"
    >
      <span class="step-icon">
        <img v-if="doneList[index]" :src="successMark" alt="" aria-hidden="true" />
        <template v-else>{{ index + 1 }}</template>
      </span>
      <span class="step-label">{{ step.label }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import successMark from '../assets/success-mark.svg';

/**
 * 顶部三步步进器（绑定应用 → 授权码 → 配置规则）
 * - currentStep：当前进行到的步骤（1-based），「绑定应用」为 1
 * - done：已完成步骤序号数组（须响应式计算，状态查询返回后打勾才能生效）
 */
const props = defineProps({
  currentStep: {
    type: Number,
    default: 1
  },
  done: {
    type: Array,
    default: () => []
  }
});

const steps = [
  { label: '绑定应用' },
  { label: '授权码' },
  { label: '配置规则' }
];

const doneList = computed(() => steps.map((_, index) => props.done.includes(index + 1)));

function stepClass(index) {
  return {
    step: true,
    'step-active': props.currentStep === index + 1,
    'step-done': doneList.value[index]
  };
}
</script>

<style scoped>
.stepper {
  display: flex;
  align-items: flex-start;
  margin: 16px 16px 24px;
  font-size: 12px;
  line-height: 20px;
}

.step {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  color: var(--color-text-t3);
}

.step::before {
  content: '';
  position: absolute;
  top: 11px;
  right: 50%;
  width: 100%;
  height: 1px;
  background: var(--color-line-l1);
}

.step:first-child::before {
  display: none;
}

.step-icon {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  box-sizing: border-box;
  border: none;
  border-radius: 50%;
  background: #f5f7fa;
  color: var(--color-text-t3);
  font-size: 12px;
  line-height: 24px;
}

.step-icon img {
  width: 12px;
  height: 12px;
}

.step-label {
  color: var(--color-text-t3);
  text-align: center;
  white-space: nowrap;
}

.step-active .step-icon {
  background: var(--color-brand-b1);
  color: var(--color-text-t1);
}

.step-active .step-label {
  color: var(--color-brand-b1);
  font-weight: 600;
}

.step-active::before {
  background: var(--color-brand-b4);
}

.step-done .step-icon {
  background: var(--color-success-g5);
}

.step-done .step-label {
  color: var(--color-success-g1);
}

.step-done::before {
  background: #86d3b7;
}
</style>
