/** True when a key press belongs to a form control or link rather than to the desktop. */
export function isInteractiveKeyboardTarget(target: HTMLElement | null) {
  if (!target) {
    return false;
  }

  return (
    target.isContentEditable ||
    Boolean(
      target.closest(
        "input, textarea, select, button, a[href], label, summary, [contenteditable=''], [contenteditable='true'], [role='button'], [role='link'], [role='menuitem']",
      ),
    )
  );
}
