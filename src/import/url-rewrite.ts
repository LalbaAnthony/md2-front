import type { UrlInputResult } from "../types/import";

const GITHUB_HOST = "github.com";
const GITHUB_RAW_HOST = "raw.githubusercontent.com";
const GIST_HOST = "gist.github.com";
const GIST_RAW_HOST = "gist.githubusercontent.com";
const GITLAB_HOST = "gitlab.com";
const GITLAB_SEPARATOR = "-";
const BLOB_SEGMENT = "blob";
const RAW_SEGMENT = "raw";
const HTTPS_PROTOCOL = "https:";
const GITHUB_BLOB_MIN_SEGMENTS = 5;
const GITLAB_NAMESPACE_MIN_SEGMENTS = 2;
const GITLAB_AFTER_SEPARATOR_MIN_SEGMENTS = 3;

export const parseImportUrl = (input: string): UrlInputResult => {
  const trimmed = input.trim();
  if (!URL.canParse(trimmed)) {
    return { ok: false, reason: "invalid" };
  }
  const url = new URL(trimmed);
  return url.protocol === HTTPS_PROTOCOL ? { ok: true, url } : { ok: false, reason: "not-https" };
};

const pathSegments = (url: URL): string[] | null => {
  const segments = url.pathname.split("/").slice(1);
  return segments.length > 0 && segments.every((segment) => segment.length > 0) ? segments : null;
};

const buildUrl = (host: string, segments: readonly string[]): URL =>
  new URL(`${HTTPS_PROTOCOL}//${host}/${segments.join("/")}`);

const rewriteGithub = (segments: readonly string[]): URL | null => {
  const [owner, repository, blob, ...rest] = segments;
  if (
    owner === undefined ||
    repository === undefined ||
    blob !== BLOB_SEGMENT ||
    segments.length < GITHUB_BLOB_MIN_SEGMENTS
  ) {
    return null;
  }
  return buildUrl(GITHUB_RAW_HOST, [owner, repository, ...rest]);
};

const rewriteGist = (segments: readonly string[]): URL | null => {
  const [user, gistId, ...rest] = segments;
  if (user === undefined || gistId === undefined || rest.length > 0) {
    return null;
  }
  return buildUrl(GIST_RAW_HOST, [user, gistId, RAW_SEGMENT]);
};

const rewriteGitlab = (segments: readonly string[]): URL | null => {
  const separatorIndex = segments.indexOf(GITLAB_SEPARATOR);
  const project = segments.slice(0, separatorIndex);
  const afterSeparator = segments.slice(separatorIndex + 1);
  if (
    separatorIndex < GITLAB_NAMESPACE_MIN_SEGMENTS ||
    afterSeparator.length < GITLAB_AFTER_SEPARATOR_MIN_SEGMENTS ||
    afterSeparator[0] !== BLOB_SEGMENT
  ) {
    return null;
  }
  return buildUrl(GITLAB_HOST, [
    ...project,
    GITLAB_SEPARATOR,
    RAW_SEGMENT,
    ...afterSeparator.slice(1),
  ]);
};

const rewriteKnownPage = (url: URL): URL | null => {
  const segments = pathSegments(url);
  if (segments === null) {
    return null;
  }
  switch (url.host) {
    case GITHUB_HOST:
      return rewriteGithub(segments);
    case GIST_HOST:
      return rewriteGist(segments);
    case GITLAB_HOST:
      return rewriteGitlab(segments);
    default:
      return null;
  }
};

export const rewriteToRawUrl = (url: URL): URL => rewriteKnownPage(url) ?? url;

export const describeFetchedUrl = (url: URL): string => `${url.host}${url.pathname}${url.search}`;
