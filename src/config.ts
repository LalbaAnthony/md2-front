import type { AppConfig, ConfigReadResult } from "./types/config";
import { readAppConfig } from "./validation/config";

export const appConfigResult: ConfigReadResult = readAppConfig();

export const requireAppConfig = (): AppConfig => {
  if (!appConfigResult.ok) {
    throw new Error("The build configuration is invalid.");
  }
  return appConfigResult.config;
};
