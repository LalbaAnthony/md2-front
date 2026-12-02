export type AppearancePreference = "system" | "light" | "dark";

export type EffectiveAppearance = "light" | "dark";

export interface AppearanceOption {
  readonly value: AppearancePreference;
  readonly label: string;
}
