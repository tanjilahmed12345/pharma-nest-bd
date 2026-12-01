/**
 * Remembers which control opened the mobile search sheet so focus can go back to
 * it on close. Safari does not focus a button when it is clicked, so the opener
 * cannot be read from `document.activeElement` there; the trigger registers itself.
 */
let opener: HTMLElement | null = null;

export function rememberSearchOpener(element: HTMLElement | null): void {
  opener = element;
}

/** Returns the registered opener once, then forgets it. */
export function takeSearchOpener(): HTMLElement | null {
  const element = opener;
  opener = null;
  return element;
}
