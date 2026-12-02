<script setup lang="ts">
import {
  BoldIcon,
  BookOpenIcon,
  CodeIcon,
  EllipsisIcon,
  FolderOpenIcon,
  GlobeIcon,
  HeadingIcon,
  InfoIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  RotateCcwIcon,
  SeparatorHorizontalIcon,
  SquareCodeIcon,
  TableIcon,
  TableOfContentsIcon,
} from "@lucide/vue";
import { computed, nextTick, ref, shallowRef, useId } from "vue";
import type { CSSProperties } from "vue";
import { useToolbarOverflow } from "../composables/use-toolbar-overflow";
import { shortcutLabels } from "../editor/keymap";
import type {
  EditorToolbarEmits,
  ShortcutLabels,
  ToolbarAction,
  ToolbarActionId,
  ToolbarItemId,
} from "../types/editor";
import BaseButton from "./BaseButton.vue";
import BaseTooltip from "./BaseTooltip.vue";

const emit = defineEmits<EditorToolbarEmits>();

const FORMATTING_ACTIONS: readonly ToolbarAction[] = [
  { id: "bold", label: "Bold", icon: BoldIcon, iconOnly: true, shortcutKey: "B" },
  { id: "italic", label: "Italic", icon: ItalicIcon, iconOnly: true, shortcutKey: "I" },
  { id: "inlineCode", label: "Inline code", icon: CodeIcon, iconOnly: true, shortcutKey: null },
  { id: "link", label: "Link", icon: LinkIcon, iconOnly: true, shortcutKey: "K" },
  { id: "heading", label: "Heading", icon: HeadingIcon, iconOnly: false, shortcutKey: null },
  { id: "bulletList", label: "List", icon: ListIcon, iconOnly: false, shortcutKey: null },
  {
    id: "numberedList",
    label: "Numbered list",
    icon: ListOrderedIcon,
    iconOnly: false,
    shortcutKey: null,
  },
  {
    id: "codeBlock",
    label: "Code block",
    icon: SquareCodeIcon,
    iconOnly: false,
    shortcutKey: null,
  },
  { id: "table", label: "Table", icon: TableIcon, iconOnly: false, shortcutKey: null },
  { id: "callout", label: "Callout", icon: InfoIcon, iconOnly: false, shortcutKey: null },
  {
    id: "pageBreak",
    label: "Page break",
    icon: SeparatorHorizontalIcon,
    iconOnly: false,
    shortcutKey: null,
  },
  {
    id: "tableOfContents",
    label: "Table of contents",
    icon: TableOfContentsIcon,
    iconOnly: false,
    shortcutKey: null,
  },
];

const DOCUMENT_ACTIONS: readonly ToolbarAction[] = [
  { id: "openFile", label: "Open file", icon: FolderOpenIcon, iconOnly: false, shortcutKey: null },
  { id: "openUrl", label: "Open URL", icon: GlobeIcon, iconOnly: false, shortcutKey: null },
  { id: "syntax", label: "Syntax", icon: BookOpenIcon, iconOnly: false, shortcutKey: null },
  { id: "reset", label: "Reset", icon: RotateCcwIcon, iconOnly: false, shortcutKey: null },
];

const MORE_ITEM_ID: ToolbarItemId = "more";
const MENU_GAP_PX = 4;
const VIEWPORT_MARGIN_PX = 8;

const toolbar = ref<HTMLElement | null>(null);
const formattingGroup = ref<HTMLElement | null>(null);
const menu = ref<HTMLElement | null>(null);
const menuId = useId();
const menuPosition = shallowRef<CSSProperties>({ top: "0px", left: "0px" });
const activeItem = ref<ToolbarItemId>("bold");

const { hiddenCount } = useToolbarOverflow(formattingGroup, FORMATTING_ACTIONS.length);

const visibleFormatting = computed(() =>
  FORMATTING_ACTIONS.slice(0, FORMATTING_ACTIONS.length - hiddenCount.value),
);
const hiddenFormatting = computed(() =>
  FORMATTING_ACTIONS.slice(FORMATTING_ACTIONS.length - hiddenCount.value),
);

const itemOrder = computed<readonly ToolbarItemId[]>(() => [
  ...visibleFormatting.value.map((action) => action.id),
  ...(hiddenFormatting.value.length > 0 ? [MORE_ITEM_ID] : []),
  ...DOCUMENT_ACTIONS.map((action) => action.id),
]);

const tabStop = computed<ToolbarItemId>(() => {
  const order = itemOrder.value;
  return order.includes(activeItem.value) ? activeItem.value : (order[0] ?? "openFile");
});

const shortcutsOf = (action: ToolbarAction): ShortcutLabels | null =>
  action.shortcutKey === null ? null : shortcutLabels(action.shortcutKey);

const focusItem = (id: ToolbarItemId): void => {
  const element = toolbar.value?.querySelector(`[data-toolbar-item="${id}"]`);
  if (element instanceof HTMLElement) {
    activeItem.value = id;
    element.focus();
  }
};

const onToolbarKeydown = (event: KeyboardEvent): void => {
  const target = event.target;
  if (!(target instanceof HTMLElement) || target.dataset["toolbarItem"] === undefined) {
    return;
  }
  const order = itemOrder.value;
  const current = order.indexOf(tabStop.value);
  const last = order.length - 1;
  const nextIndex = ((): number | null => {
    switch (event.key) {
      case "ArrowRight":
        return current >= last ? 0 : current + 1;
      case "ArrowLeft":
        return current <= 0 ? last : current - 1;
      case "Home":
        return 0;
      case "End":
        return last;
      default:
        return null;
    }
  })();
  if (nextIndex === null) {
    return;
  }
  const next = order[nextIndex];
  if (next !== undefined) {
    event.preventDefault();
    focusItem(next);
  }
};

const onItemFocus = (id: ToolbarItemId): void => {
  activeItem.value = id;
};

const runAction = (id: ToolbarActionId): void => {
  emit("action", id);
};

const placeMenu = (): void => {
  const button = toolbar.value?.querySelector(`[data-toolbar-item="${MORE_ITEM_ID}"]`);
  const list = menu.value;
  if (!(button instanceof HTMLElement) || list === null) {
    return;
  }
  const anchor = button.getBoundingClientRect();
  const width = list.getBoundingClientRect().width;
  const maxLeft = window.innerWidth - width - VIEWPORT_MARGIN_PX;
  const left = Math.max(VIEWPORT_MARGIN_PX, Math.min(anchor.right - width, maxLeft));
  menuPosition.value = {
    top: `${String(anchor.bottom + MENU_GAP_PX)}px`,
    left: `${String(left)}px`,
  };
};

const revealMenu = async (list: HTMLElement): Promise<void> => {
  placeMenu();
  await nextTick();
  const first = list.querySelector("button");
  if (first instanceof HTMLElement) {
    first.focus();
  }
};

const onMenuToggle = (): void => {
  const list = menu.value;
  if (list !== null && list.matches(":popover-open")) {
    void revealMenu(list);
  }
};

const runMenuAction = (id: ToolbarActionId): void => {
  menu.value?.hidePopover();
  emit("action", id);
};
</script>

<template>
  <div
    ref="toolbar"
    role="toolbar"
    aria-label="Editor"
    class="flex flex-wrap items-center gap-x-3 gap-y-2"
    @keydown="onToolbarKeydown"
  >
    <div ref="formattingGroup" class="flex min-w-0 flex-1 basis-full items-center gap-1 sm:basis-0">
      <template v-for="action in visibleFormatting" :key="action.id">
        <BaseTooltip
          v-if="action.iconOnly"
          v-slot="{ describedBy }"
          :label="action.label"
          :shortcut="shortcutsOf(action)?.visible ?? null"
        >
          <BaseButton
            variant="toolbar"
            :data-toolbar-item="action.id"
            :tabindex="tabStop === action.id ? 0 : -1"
            :aria-label="action.label"
            :aria-keyshortcuts="shortcutsOf(action)?.aria"
            :aria-describedby="describedBy"
            @focus="onItemFocus(action.id)"
            @click="runAction(action.id)"
          >
            <component :is="action.icon" class="size-4" aria-hidden="true" />
          </BaseButton>
        </BaseTooltip>
        <BaseButton
          v-else
          variant="toolbar"
          :data-toolbar-item="action.id"
          :tabindex="tabStop === action.id ? 0 : -1"
          @focus="onItemFocus(action.id)"
          @click="runAction(action.id)"
        >
          <component :is="action.icon" class="size-4" aria-hidden="true" />
          {{ action.label }}
        </BaseButton>
      </template>
      <BaseButton
        v-if="hiddenFormatting.length > 0"
        variant="toolbar"
        :data-toolbar-item="MORE_ITEM_ID"
        :tabindex="tabStop === MORE_ITEM_ID ? 0 : -1"
        aria-label="More actions"
        :aria-controls="menuId"
        :popovertarget="menuId"
        @focus="onItemFocus(MORE_ITEM_ID)"
      >
        <EllipsisIcon class="size-4" aria-hidden="true" />
      </BaseButton>
      <div
        :id="menuId"
        ref="menu"
        popover="auto"
        class="fixed inset-auto m-0 min-w-56 rounded-overlay border border-border bg-surface-raised p-1 text-text shadow-overlay"
        :style="menuPosition"
        @toggle="onMenuToggle"
      >
        <ul class="flex flex-col">
          <li v-for="action in hiddenFormatting" :key="action.id">
            <BaseButton
              variant="menu"
              :aria-keyshortcuts="shortcutsOf(action)?.aria"
              @click="runMenuAction(action.id)"
            >
              <component :is="action.icon" class="size-4 shrink-0" aria-hidden="true" />
              <span class="flex-1 text-left">{{ action.label }}</span>
              <kbd
                v-if="action.shortcutKey !== null"
                class="font-sans text-text-muted"
                aria-hidden="true"
              >
                {{ shortcutsOf(action)?.visible }}
              </kbd>
            </BaseButton>
          </li>
        </ul>
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-1">
      <BaseButton
        v-for="action in DOCUMENT_ACTIONS"
        :key="action.id"
        variant="toolbar"
        :data-toolbar-item="action.id"
        :tabindex="tabStop === action.id ? 0 : -1"
        @focus="onItemFocus(action.id)"
        @click="runAction(action.id)"
      >
        <component :is="action.icon" class="size-4" aria-hidden="true" />
        {{ action.label }}
      </BaseButton>
    </div>
  </div>
</template>
