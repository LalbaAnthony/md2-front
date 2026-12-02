import { defineStore } from "pinia";
import { computed, onScopeDispose, ref, watch } from "vue";
import { convertDocument } from "../api/client";
import { requireAppConfig } from "../config";
import { SIZE_COUNTER_DEBOUNCE_MS } from "../constants";
import { downloadBlob } from "../conversion/download";
import {
  CONVERT_REASONS,
  countdownReason,
  failureMessage,
  successSummary,
  warningSentence,
} from "../conversion/messages";
import { buildConvertRequestBody } from "../conversion/request";
import { classifySize, serializeRequestBody, utf8ByteLength } from "../conversion/size";
import type { ApiFailure, FormatDescriptor } from "../types/api";
import type { ConvertAvailability, SizeState } from "../types/conversion";
import { useCatalogueStore } from "./catalogue";
import { isBlankDocument, useDocumentStore } from "./document";
import { useSettingsStore } from "./settings";
import { useStatusStore } from "./status";

const CATALOGUE_RELOAD_CODES: readonly string[] = ["THEME_NOT_FOUND", "FORMAT_NOT_FOUND"];

export const useConversionStore = defineStore("conversion", () => {
  const catalogue = useCatalogueStore();
  const settings = useSettingsStore();
  const documentStore = useDocumentStore();
  const status = useStatusStore();
  const limitBytes = requireAppConfig().maxRequestBytes;

  const busy = ref(false);
  const serializedBody = (): string =>
    serializeRequestBody(buildConvertRequestBody(documentStore.text, settings.snapshot));
  const requestBytes = ref(utf8ByteLength(serializedBody()));
  let sizeTimer: number | null = null;

  const measureNow = (): number => {
    if (sizeTimer !== null) {
      window.clearTimeout(sizeTimer);
      sizeTimer = null;
    }
    requestBytes.value = utf8ByteLength(serializedBody());
    return requestBytes.value;
  };

  watch([() => documentStore.text, () => settings.snapshot], () => {
    if (sizeTimer !== null) {
      window.clearTimeout(sizeTimer);
    }
    sizeTimer = window.setTimeout(measureNow, SIZE_COUNTER_DEBOUNCE_MS);
  });

  onScopeDispose(() => {
    if (sizeTimer !== null) {
      window.clearTimeout(sizeTimer);
    }
  });

  const sizeState = computed<SizeState>(() => classifySize(requestBytes.value, limitBytes));

  const availability = computed<ConvertAvailability>(() => {
    const blocked = (reason: string | null): ConvertAvailability => ({
      enabled: false,
      busy: false,
      reason,
    });
    if (catalogue.loadState === "loading") {
      return blocked(CONVERT_REASONS.catalogueLoading);
    }
    if (catalogue.loadState === "failed") {
      return blocked(CONVERT_REASONS.catalogueFailed);
    }
    if (busy.value) {
      return { enabled: false, busy: true, reason: null };
    }
    if (status.countdownRunning) {
      return blocked(countdownReason(status.countdownRemaining));
    }
    if (isBlankDocument(documentStore.text)) {
      return blocked(CONVERT_REASONS.emptyDocument);
    }
    if (sizeState.value === "over") {
      return blocked(CONVERT_REASONS.tooLarge);
    }
    if (!settings.filenameValid) {
      return blocked(CONVERT_REASONS.invalidFilename);
    }
    return { enabled: true, busy: false, reason: null };
  });

  const reportFailure = (failure: ApiFailure): void => {
    const requestId = failure.kind === "http" ? failure.requestId : null;
    status.showFailure(failureMessage(failure, limitBytes), requestId);
    if (failure.kind !== "http") {
      return;
    }
    if (failure.retryAfterSeconds !== null) {
      status.startCountdown(failure.retryAfterSeconds);
    }
    if (CATALOGUE_RELOAD_CODES.includes(failure.code)) {
      void catalogue.load({ announce: false });
    }
  };

  const reportSuccess = (
    sentFormat: FormatDescriptor,
    outputFormatId: string,
    durationMs: number | null,
    warningCount: number | null,
  ): void => {
    const outputFormat = catalogue.formatById(outputFormatId) ?? sentFormat;
    status.showSuccess({
      summary: successSummary({
        formatLabel: outputFormat.label,
        fileExtension: outputFormat.fileExtension,
        durationMs,
        warningCount,
      }),
      warningSentence: warningSentence(warningCount),
      limitationsAvailable: catalogue.selectedCaveats.length > 0,
    });
  };

  const convert = async (): Promise<void> => {
    const current = availability.value;
    if (!current.enabled) {
      if (current.reason !== null) {
        status.announce(current.reason);
      }
      return;
    }
    const format = catalogue.selectedFormat;
    if (format === null) {
      status.announce(CONVERT_REASONS.catalogueFailed);
      return;
    }
    const body = serializedBody();
    requestBytes.value = utf8ByteLength(body);
    if (requestBytes.value > limitBytes) {
      status.announce(CONVERT_REASONS.tooLarge);
      return;
    }
    status.clear();
    busy.value = true;
    const result = await convertDocument(body, format);
    busy.value = false;
    if (!result.ok) {
      reportFailure(result.failure);
      return;
    }
    const { blob, headers } = result.value;
    downloadBlob(blob, headers.fileName);
    reportSuccess(format, headers.outputFormatId, headers.durationMs, headers.warningCount);
  };

  return {
    busy,
    requestBytes,
    limitBytes,
    sizeState,
    availability,
    measureNow,
    convert,
  };
});
