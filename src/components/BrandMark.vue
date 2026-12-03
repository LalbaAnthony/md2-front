<script setup lang="ts">
import {
  BRAND_MARK_DIGIT_PATH,
  BRAND_MARK_LETTER_PATH,
  BRAND_MARK_VIEW_BOX,
  BRAND_NAME,
} from "../constants";
</script>

<template>
  <svg :viewBox="BRAND_MARK_VIEW_BOX" role="img" :aria-label="BRAND_NAME">
    <rect
      x="0.5"
      y="0.5"
      width="31"
      height="31"
      rx="5.5"
      class="fill-brand-tile stroke-brand-edge"
    />
    <path :d="BRAND_MARK_LETTER_PATH" class="fill-brand-letter" />
    <path :d="BRAND_MARK_DIGIT_PATH" class="fill-brand-digit" />
  </svg>
</template>
