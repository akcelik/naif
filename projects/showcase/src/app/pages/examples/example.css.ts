/**
 * What every plate of the examples shares (K-81): the plate is the content
 * area of an application, set on the page's ground as wide as the leaf; it
 * reflows down to 320 px. A plate's own layout goes in its own styles.
 */
export const EXAMPLE_STYLES = `
  .plate {
    display: grid;
    gap: 16px;
    min-width: 0;
    color: var(--nf-text-primary);
  }
`;
