<script setup lang="ts">
import { keyboardGuideEntries, SYNTAX_GUIDE_ENTRIES } from "../content/syntax-guide";
import { modifierLabel } from "../editor/keymap";
import type { SyntaxGuideDialogEmits, SyntaxGuideDialogProps } from "../types/ui";
import BaseButton from "./BaseButton.vue";
import BaseDialog from "./BaseDialog.vue";
import CopyButton from "./CopyButton.vue";

const props = defineProps<SyntaxGuideDialogProps>();
const emit = defineEmits<SyntaxGuideDialogEmits>();

const keyboardEntries = keyboardGuideEntries(modifierLabel());
</script>

<template>
  <BaseDialog :open="props.open" title="Markdown syntax" wide @close="emit('close')">
    <div class="flex flex-col gap-6">
      <section v-for="entry in SYNTAX_GUIDE_ENTRIES" :key="entry.title" class="flex flex-col gap-2">
        <h3 class="font-semibold">{{ entry.title }}</h3>
        <p class="text-text-muted">{{ entry.sentence }}</p>
        <div v-if="entry.snippet !== null" class="flex flex-col items-start gap-2">
          <pre
            class="w-full rounded-control border border-border bg-surface-sunken p-3 font-mono text-sm break-words whitespace-pre-wrap"
          ><code>{{ entry.snippet }}</code></pre>
          <CopyButton :text="entry.snippet" label="Copy" />
        </div>
      </section>
      <section class="flex flex-col gap-2">
        <h3 class="font-semibold">Keyboard</h3>
        <dl class="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          <div v-for="entry in keyboardEntries" :key="entry.keys" class="contents">
            <dt>
              <kbd
                class="rounded-control border border-border bg-surface-sunken px-1.5 font-mono text-sm"
              >
                {{ entry.keys }}
              </kbd>
            </dt>
            <dd class="text-text-muted">{{ entry.description }}</dd>
          </div>
        </dl>
      </section>
    </div>
    <template #actions>
      <BaseButton variant="secondary" @click="emit('close')">Close</BaseButton>
    </template>
  </BaseDialog>
</template>
