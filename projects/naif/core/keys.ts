/**
 * A key of the keyboard, as a shortcut names it — `<kbd class="naif-key">Esc</kbd>`:
 * felt, not drawn (K-8), a plate one tone off the sheet in mono, the second
 * ink; no edge and no raised foot. The command palette and the hotkeys'
 * help draw their keys with it (K-52). The keys of a shortcut read left to
 * right in every language, as a number does.
 */
export const NAIF_KEY_STYLES = `
  .naif-key {
    display: inline-block;
    min-width: 1.5em;
    padding: 1px 6px;
    border: 0;
    border-radius: 0;
    background: var(--nf-fill-plate);
    color: var(--nf-text-secondary);
    font: var(--nf-type-small);
    font-family: var(--nf-font-mono);
    text-align: center;
    white-space: nowrap;
  }
  @media (forced-colors: active) {
    .naif-key {
      border: 1px solid CanvasText;
    }
  }
`;
