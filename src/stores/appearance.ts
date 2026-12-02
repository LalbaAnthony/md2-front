import { defineStore } from "pinia";
import { computed, onScopeDispose, ref, watchEffect } from "vue";
import { DARK_SCHEME_QUERY } from "../constants";
import { loadAppearancePreference, saveAppearancePreference } from "../persistence/storage";
import type { AppearancePreference, EffectiveAppearance } from "../types/appearance";
import { useStatusStore } from "./status";

const DARK_CLASS = "dark";

export const useAppearanceStore = defineStore("appearance", () => {
  const status = useStatusStore();
  const preference = ref<AppearancePreference>(loadAppearancePreference());
  const darkMedia = window.matchMedia(DARK_SCHEME_QUERY);
  const systemDark = ref(darkMedia.matches);

  const onSystemChange = (event: MediaQueryListEvent): void => {
    systemDark.value = event.matches;
  };
  darkMedia.addEventListener("change", onSystemChange);
  onScopeDispose(() => {
    darkMedia.removeEventListener("change", onSystemChange);
  });

  const effective = computed<EffectiveAppearance>(() => {
    if (preference.value === "system") {
      return systemDark.value ? "dark" : "light";
    }
    return preference.value;
  });

  watchEffect(() => {
    document.documentElement.classList.toggle(DARK_CLASS, effective.value === "dark");
  });

  const setPreference = (next: AppearancePreference): void => {
    preference.value = next;
    if (saveAppearancePreference(next) === "failed") {
      status.reportStorageFailure();
    }
  };

  return { preference, effective, setPreference };
});
