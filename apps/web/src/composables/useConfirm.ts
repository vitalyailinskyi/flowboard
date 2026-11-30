import { reactive } from 'vue';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
}

export const confirmState = reactive({
  open: false,
  options: { title: '', message: '' } as ConfirmOptions,
  resolve: null as ((value: boolean) => void) | null,
});

export function answerConfirm(value: boolean) {
  confirmState.resolve?.(value);
  confirmState.resolve = null;
  confirmState.open = false;
}

export function useConfirm() {
  function confirm(options: ConfirmOptions) {
    confirmState.options = options;
    confirmState.open = true;
    return new Promise<boolean>((resolve) => {
      confirmState.resolve = resolve;
    });
  }

  return { confirm };
}
