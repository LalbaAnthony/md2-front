export const DEFAULT_THEME_ID = "default";
export const DEFAULT_FORMAT_ID = "docx";

export const CATALOGUE_TIMEOUT_MS = 15_000;
export const CONVERT_TIMEOUT_MS = 60_000;
export const RETRY_AFTER_FALLBACK_SECONDS = 5;

export const AUTOSAVE_DEBOUNCE_MS = 500;
export const SIZE_COUNTER_DEBOUNCE_MS = 200;
export const SIZE_WARNING_RATIO = 0.9;
export const URL_IMPORT_TIMEOUT_MS = 15_000;
export const OBJECT_URL_LIFETIME_MS = 60_000;
export const COPY_FEEDBACK_MS = 2_000;
export const COUNTDOWN_TICK_MS = 1_000;

export const STATE_STORAGE_KEY = "md2-front:state:v1";
export const APPEARANCE_STORAGE_KEY = "md2-front:appearance";
export const STORED_STATE_VERSION = 1;

export const TITLE_MAX_LENGTH = 500;
export const SUBTITLE_MAX_LENGTH = 500;
export const AUTHOR_MAX_LENGTH = 200;
export const AUTHORS_MAX_ENTRIES = 20;
export const DATE_MAX_LENGTH = 100;
export const SUBJECT_MAX_LENGTH = 500;
export const KEYWORD_MAX_LENGTH = 100;
export const KEYWORDS_MAX_ENTRIES = 50;
export const LANGUAGE_MAX_LENGTH = 35;
export const FILENAME_MAX_LENGTH = 200;
export const FILENAME_PATTERN = /^[\w\-. ]+$/;

export const THEMES_PATH = "/v1/themes";
export const FORMATS_PATH = "/v1/formats";
export const CONVERT_PATH = "/v1/convert";

export const FRONT_REPOSITORY_URL = "https://github.com/LalbaAnthony/md2-front";
export const API_REPOSITORY_URL = "https://github.com/LalbaAnthony/md2-api";

export const WIDE_LAYOUT_QUERY = "(min-width: 1024px)";
export const LINE_NUMBERS_QUERY = "(min-width: 640px)";
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export const MARKDOWN_FILE_ACCEPT = ".md,.markdown,.mdown,.txt,text/markdown,text/plain";
export const FALLBACK_FILE_BASENAME = "document";

export const CONVERTER_ROUTE_NAME = "converter";
export const LEGAL_ROUTE_NAME = "legal";
export const PRIVACY_ROUTE_NAME = "privacy";
export const NOT_FOUND_ROUTE_NAME = "not-found";
export const KNOWN_LIMITATIONS_ID = "known-limitations";
