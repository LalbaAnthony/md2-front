<script setup lang="ts">
import type { ConfirmDialogEmits, ConfirmDialogProps } from "../types/ui";
import BaseButton from "./BaseButton.vue";
import BaseDialog from "./BaseDialog.vue";

const props = defineProps<ConfirmDialogProps>();
const emit = defineEmits<ConfirmDialogEmits>();
</script>

<template>
  <BaseDialog :open="props.open" :title="props.title" @close="emit('cancel')">
    <p>{{ props.message }}</p>
    <template #actions>
      <BaseButton variant="secondary" autofocus @click="emit('cancel')">Cancel</BaseButton>
      <BaseButton :variant="props.danger ? 'danger' : 'primary'" @click="emit('confirm')">
        {{ props.confirmLabel }}
      </BaseButton>
    </template>
  </BaseDialog>
</template>
