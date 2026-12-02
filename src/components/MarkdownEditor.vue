<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { createMarkdownEditor } from "../editor/setup";
import { useDocumentStore } from "../stores/document";
import type { EditorController, MarkdownEditorEmits, MarkdownEditorProps } from "../types/editor";

const props = defineProps<MarkdownEditorProps>();
const emit = defineEmits<MarkdownEditorEmits>();

const documentStore = useDocumentStore();
const host = ref<HTMLDivElement | null>(null);
let controller: EditorController | null = null;

onMounted(() => {
  const parent = host.value;
  if (parent === null) {
    throw new Error("The editor host element is missing.");
  }
  controller = createMarkdownEditor({
    parent,
    initialText: documentStore.text,
    dark: props.dark,
    onTextChange: (text) => {
      documentStore.updateFromEditor(text);
    },
    onConvertShortcut: () => {
      emit("convert-shortcut");
    },
  });
  documentStore.registerEditor(controller);
});

watch(
  () => props.dark,
  (dark) => {
    controller?.setDark(dark);
  },
);

onBeforeUnmount(() => {
  if (controller !== null) {
    documentStore.unregisterEditor(controller);
    controller.destroy();
    controller = null;
  }
});
</script>

<template>
  <div
    ref="host"
    class="flex flex-col overflow-hidden rounded-control border border-border-strong bg-surface-raised focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus"
  />
</template>
