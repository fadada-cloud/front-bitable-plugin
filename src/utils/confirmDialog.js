import { createApp, h } from 'vue';
import ConfirmDialog from './ConfirmDialog.vue';

/**
 * 轻量确认弹窗（替代主工程 vant DialogConfirm 的 Promise 语义）：
 * 确认 → resolve；取消 → reject（与原 Dialog.confirm 行为一致，调用方 catch 分流）。
 * @param {{title: string, message: string, confirmButtonText: string, cancelButtonText: string}} options
 * @returns {Promise<void>}
 */
export function confirmDialog(options) {
  return new Promise((resolve, reject) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const app = createApp({
      render: () =>
        h(ConfirmDialog, {
          title: options.title || '提示',
          message: options.message || '',
          confirmButtonText: options.confirmButtonText || '确认',
          cancelButtonText: options.cancelButtonText || '取消',
          onConfirm: () => finish(true),
          onCancel: () => finish(false)
        })
    });
    function finish(confirmed) {
      app.unmount();
      container.remove();
      if (confirmed) {
        resolve();
      } else {
        reject(new Error('dialog canceled'));
      }
    }
    app.mount(container);
  });
}
