/** Closes a dialog, asking first when typed changes would be lost. Does nothing while a save is running. */
export function closeSafely(unsaved: boolean, busy: boolean, onClose: () => void) {
  if (busy) return;
  if (!unsaved || window.confirm("Close without saving? Your changes will be lost.")) onClose();
}
