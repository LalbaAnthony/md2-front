import { nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { Ref } from "vue";
import type { ToolbarOverflowHandle } from "../types/ui";

const fitsHorizontally = (element: HTMLElement): boolean =>
  element.scrollWidth <= element.clientWidth;

export const useToolbarOverflow = (
  container: Ref<HTMLElement | null>,
  maxHidden: number,
): ToolbarOverflowHandle => {
  const hiddenCount = ref(0);
  let measuring = false;
  let measureAgain = false;
  let observer: ResizeObserver | null = null;

  const measure = async (): Promise<void> => {
    if (measuring) {
      measureAgain = true;
      return;
    }
    measuring = true;
    const element = container.value;
    if (element !== null) {
      hiddenCount.value = 0;
      await nextTick();
      while (!fitsHorizontally(element) && hiddenCount.value < maxHidden) {
        hiddenCount.value += 1;
        await nextTick();
      }
    }
    measuring = false;
    if (measureAgain) {
      measureAgain = false;
      await measure();
    }
  };

  onMounted(() => {
    const element = container.value;
    if (element === null) {
      return;
    }
    observer = new ResizeObserver(() => {
      void measure();
    });
    observer.observe(element);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
  });

  return { hiddenCount };
};
