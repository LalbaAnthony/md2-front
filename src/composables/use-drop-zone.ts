import { onBeforeUnmount, onMounted, ref } from "vue";
import type { Ref } from "vue";
import type { DropZoneHandle, DropZoneOptions } from "../types/ui";

const FILES_TYPE = "Files";

const carriesFiles = (event: DragEvent): boolean =>
  event.dataTransfer?.types.includes(FILES_TYPE) ?? false;

export const useDropZone = (
  target: Ref<HTMLElement | null>,
  options: DropZoneOptions,
): DropZoneHandle => {
  const dragging = ref(false);
  let depth = 0;

  const onDragEnter = (event: DragEvent): void => {
    if (!carriesFiles(event)) {
      return;
    }
    event.preventDefault();
    depth += 1;
    dragging.value = true;
  };

  const onDragOver = (event: DragEvent): void => {
    if (!carriesFiles(event)) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = "copy";
    }
  };

  const onDragLeave = (event: DragEvent): void => {
    if (!carriesFiles(event)) {
      return;
    }
    depth = Math.max(0, depth - 1);
    dragging.value = depth > 0;
  };

  const onDrop = (event: DragEvent): void => {
    if (!carriesFiles(event)) {
      return;
    }
    event.preventDefault();
    depth = 0;
    dragging.value = false;
    options.onDrop(Array.from(event.dataTransfer?.files ?? []));
  };

  onMounted(() => {
    const element = target.value;
    if (element === null) {
      return;
    }
    element.addEventListener("dragenter", onDragEnter);
    element.addEventListener("dragover", onDragOver);
    element.addEventListener("dragleave", onDragLeave);
    element.addEventListener("drop", onDrop);
  });

  onBeforeUnmount(() => {
    const element = target.value;
    if (element === null) {
      return;
    }
    element.removeEventListener("dragenter", onDragEnter);
    element.removeEventListener("dragover", onDragOver);
    element.removeEventListener("dragleave", onDragLeave);
    element.removeEventListener("drop", onDrop);
  });

  return { dragging };
};
