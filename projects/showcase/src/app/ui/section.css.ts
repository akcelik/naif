/**
 * The head of one component on a page of several: its spec section as a
 * label, its name, one paragraph. Shared by every section component.
 */
export const SECTION_STYLES = `
  .component {
    margin-top: 72px;
    padding-top: 40px;
    border-top: 1px solid var(--nf-line-rule);
  }
  .component__label {
    font: var(--nf-type-label);
    letter-spacing: var(--nf-type-label-tracking);
    text-transform: uppercase;
    color: var(--nf-text-secondary);
  }
  .component__title {
    margin: 8px 0 0;
    font: var(--nf-type-section);
    letter-spacing: var(--nf-type-section-tracking);
  }
  .component__lead {
    max-width: 78ch;
    margin: 8px 0 0;
    color: var(--nf-text-secondary);
  }
`;
