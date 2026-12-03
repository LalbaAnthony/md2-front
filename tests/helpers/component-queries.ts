import { DOMWrapper } from "@vue/test-utils";

const WHITESPACE_RUN = /\s+/g;

export const rootElement = (wrapper: { readonly element: Element }): HTMLElement => {
  const { element } = wrapper;
  if (!(element instanceof HTMLElement)) {
    throw new Error("The component renders no root element.");
  }
  return element;
};

export const normalizedText = (element: Element): string =>
  element.textContent.replace(WHITESPACE_RUN, " ").trim();

const visibleToAssistiveTechnology = (element: Element): Element => {
  const copy = element.cloneNode(true);
  if (!(copy instanceof Element)) {
    throw new Error("An element clone is not an element.");
  }
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) {
    hidden.remove();
  }
  return copy;
};

export const accessibleName = (element: Element): string =>
  element.getAttribute("aria-label") ?? normalizedText(visibleToAssistiveTechnology(element));

export const brandMarkName = (container: Element): string | null => {
  const marks = container.querySelectorAll('svg[role="img"]');
  if (marks.length !== 1) {
    throw new Error(`Expected one brand mark, found ${String(marks.length)}.`);
  }
  return marks[0]?.getAttribute("aria-label") ?? null;
};

export const buttonNames = (root: Element): string[] =>
  Array.from(root.querySelectorAll("button"), accessibleName);

export const findButton = (root: Element, name: string): HTMLButtonElement | undefined =>
  Array.from(root.querySelectorAll("button")).find((button) => accessibleName(button) === name);

export const buttonNamed = (root: Element, name: string): DOMWrapper<HTMLButtonElement> => {
  const button = findButton(root, name);
  if (button === undefined) {
    throw new Error(`No button is named ${name}.`);
  }
  return new DOMWrapper(button);
};

export const elementById = (root: Element, id: string): HTMLElement => {
  const element = Array.from(root.querySelectorAll("[id]")).find(
    (candidate) => candidate.id === id,
  );
  if (!(element instanceof HTMLElement)) {
    throw new Error(`No element has the id ${id}.`);
  }
  return element;
};

export const describedByText = (root: Element, control: Element): string =>
  (control.getAttribute("aria-describedby") ?? "")
    .split(" ")
    .filter((id) => id.length > 0)
    .map((id) => normalizedText(elementById(root, id)))
    .join(" ");

export const controlLabelled = (root: Element, label: string): DOMWrapper<HTMLElement> => {
  const labelElement = Array.from(root.querySelectorAll("label")).find(
    (candidate) => normalizedText(candidate) === label,
  );
  if (labelElement === undefined) {
    throw new Error(`No label reads ${label}.`);
  }
  return new DOMWrapper(elementById(root, labelElement.htmlFor));
};

export const selectLabelled = (root: Element, label: string): HTMLSelectElement => {
  const control = controlLabelled(root, label).element;
  if (!(control instanceof HTMLSelectElement)) {
    throw new Error(`The control labelled ${label} is not a select.`);
  }
  return control;
};

export const inputLabelled = (root: Element, label: string): HTMLInputElement => {
  const control = controlLabelled(root, label).element;
  if (!(control instanceof HTMLInputElement)) {
    throw new Error(`The control labelled ${label} is not an input.`);
  }
  return control;
};

export const optionLabels = (select: HTMLSelectElement): string[] =>
  Array.from(select.options, (option) => normalizedText(option));

export const selectedLabel = (select: HTMLSelectElement): string => {
  const option = select.selectedOptions[0];
  return option === undefined ? "" : normalizedText(option);
};

export const headingTexts = (root: Element, selector: string): string[] =>
  Array.from(root.querySelectorAll(selector), normalizedText);
