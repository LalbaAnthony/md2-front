<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import ConfirmDialog from "../components/ConfirmDialog.vue";
import ConversionStatus from "../components/ConversionStatus.vue";
import ConvertAction from "../components/ConvertAction.vue";
import DropOverlay from "../components/DropOverlay.vue";
import EditorToolbar from "../components/EditorToolbar.vue";
import MarkdownEditor from "../components/MarkdownEditor.vue";
import SettingsPanel from "../components/SettingsPanel.vue";
import SizeCounter from "../components/SizeCounter.vue";
import SyntaxGuideDialog from "../components/SyntaxGuideDialog.vue";
import UrlImportDialog from "../components/UrlImportDialog.vue";
import { useDropZone } from "../composables/use-drop-zone";
import { MARKDOWN_FILE_ACCEPT, WIDE_LAYOUT_QUERY } from "../constants";
import { replaceConfirmationMessage } from "../conversion/messages";
import { isConvertShortcut } from "../editor/keymap";
import { useAppearanceStore } from "../stores/appearance";
import { useConversionStore } from "../stores/conversion";
import { useDocumentStore } from "../stores/document";
import { useSettingsStore } from "../stores/settings";
import { useStatusStore } from "../stores/status";
import type { ToolbarActionId } from "../types/editor";

const appearance = useAppearanceStore();
const conversion = useConversionStore();
const documentStore = useDocumentStore();
const settings = useSettingsStore();
const status = useStatusStore();

const editorColumn = ref<HTMLElement | null>(null);
const actionBar = ref<HTMLElement | null>(null);
const fileInput = ref<HTMLInputElement | null>(null);
const resetOpen = ref(false);
const urlOpen = ref(false);
const urlError = ref<string | null>(null);
const syntaxOpen = ref(false);

const dark = computed(() => appearance.effective === "dark");

const replaceOpen = computed(() => documentStore.pendingReplacement !== null && !urlOpen.value);
const replaceMessage = computed(() => {
  const pending = documentStore.pendingReplacement;
  return pending === null ? "" : replaceConfirmationMessage(pending.sourceName);
});

const anyDialogOpen = computed(
  () => resetOpen.value || urlOpen.value || syntaxOpen.value || replaceOpen.value,
);

const { dragging } = useDropZone(editorColumn, {
  onDrop: (files) => {
    void documentStore.openFiles(files);
  },
});

const convert = (): void => {
  void conversion.convert();
};

const openFilePicker = (): void => {
  fileInput.value?.click();
};

const onFileChosen = (event: Event): void => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || target.files === null) {
    return;
  }
  const files = Array.from(target.files);
  target.value = "";
  void documentStore.openFiles(files);
};

const openUrlDialog = (): void => {
  urlError.value = null;
  urlOpen.value = true;
};

const closeUrlDialog = (): void => {
  urlOpen.value = false;
};

const submitUrl = async (input: string): Promise<void> => {
  urlError.value = null;
  const outcome = await documentStore.openUrl(input);
  if (outcome.ok) {
    urlOpen.value = false;
    return;
  }
  urlError.value = outcome.message;
};

const onUrlSubmit = (input: string): void => {
  void submitUrl(input);
};

const confirmReset = (): void => {
  resetOpen.value = false;
  documentStore.resetAll();
};

const onToolbarAction = (action: ToolbarActionId): void => {
  switch (action) {
    case "openFile":
      openFilePicker();
      return;
    case "openUrl":
      openUrlDialog();
      return;
    case "syntax":
      syntaxOpen.value = true;
      return;
    case "reset":
      resetOpen.value = true;
      return;
    case "bold":
    case "italic":
    case "inlineCode":
    case "link":
    case "heading":
    case "bulletList":
    case "numberedList":
    case "codeBlock":
    case "table":
    case "callout":
    case "pageBreak":
    case "tableOfContents":
      documentStore.runCommand(action);
      return;
  }
};

const onWindowKeydown = (event: KeyboardEvent): void => {
  if (event.defaultPrevented || !isConvertShortcut(event)) {
    return;
  }
  if (anyDialogOpen.value) {
    return;
  }
  event.preventDefault();
  convert();
};

const wideLayout = window.matchMedia(WIDE_LAYOUT_QUERY);
let actionBarObserver: ResizeObserver | null = null;

const updateScrollPadding = (): void => {
  const bar = actionBar.value;
  const padding = bar === null || wideLayout.matches ? "" : `${String(bar.offsetHeight)}px`;
  document.documentElement.style.setProperty("scroll-padding-bottom", padding);
};

onMounted(() => {
  window.addEventListener("keydown", onWindowKeydown);
  wideLayout.addEventListener("change", updateScrollPadding);
  if (actionBar.value !== null) {
    actionBarObserver = new ResizeObserver(updateScrollPadding);
    actionBarObserver.observe(actionBar.value);
  }
  updateScrollPadding();
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onWindowKeydown);
  wideLayout.removeEventListener("change", updateScrollPadding);
  actionBarObserver?.disconnect();
  actionBarObserver = null;
  document.documentElement.style.removeProperty("scroll-padding-bottom");
});
</script>

<template>
  <div class="lg:flex lg:h-full lg:min-h-0">
    <div
      ref="editorColumn"
      class="relative flex flex-col gap-3 p-4 lg:min-h-0 lg:min-w-0 lg:flex-1"
    >
      <EditorToolbar @action="onToolbarAction" />
      <MarkdownEditor
        class="min-h-editor lg:min-h-0 lg:flex-1"
        :dark="dark"
        @convert-shortcut="convert"
      />
      <SizeCounter :bytes="conversion.requestBytes" :limit-bytes="conversion.limitBytes" />
      <DropOverlay :visible="dragging" />
      <input
        ref="fileInput"
        type="file"
        class="hidden"
        :accept="MARKDOWN_FILE_ACCEPT"
        @change="onFileChosen"
      />
    </div>
    <div
      class="max-lg:contents lg:flex lg:w-96 lg:shrink-0 lg:flex-col lg:border-l lg:border-border lg:bg-surface-raised"
    >
      <div
        class="border-t border-border bg-surface-raised p-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:border-t-0"
      >
        <SettingsPanel />
      </div>
      <div
        ref="actionBar"
        class="sticky bottom-0 z-10 flex flex-col gap-2 border-t border-border-strong bg-surface-raised px-4 py-3 lg:static lg:border-border"
      >
        <ConvertAction :availability="conversion.availability" @convert="convert" />
        <ConversionStatus
          :status="status.message"
          @show-limitations="settings.requestLimitationsReveal"
        />
      </div>
    </div>
    <UrlImportDialog
      :open="urlOpen"
      :busy="documentStore.urlImportBusy"
      :error="urlError"
      @submit="onUrlSubmit"
      @close="closeUrlDialog"
    />
    <ConfirmDialog
      :open="replaceOpen"
      title="Replace the current document?"
      :message="replaceMessage"
      confirm-label="Replace"
      :danger="false"
      @confirm="documentStore.confirmReplacement"
      @cancel="documentStore.cancelReplacement"
    />
    <ConfirmDialog
      :open="resetOpen"
      title="Reset everything?"
      message="The editor returns to the sample document and every setting to its default. Your current text will be replaced."
      confirm-label="Reset"
      :danger="true"
      @confirm="confirmReset"
      @cancel="resetOpen = false"
    />
    <SyntaxGuideDialog :open="syntaxOpen" @close="syntaxOpen = false" />
  </div>
</template>
