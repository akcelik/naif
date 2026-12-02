import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A component's künye — its record of identity: the props it takes, their
 * types, defaults and notes (decision K-12). Set as a book's table: no frame
 * and no band, a rule under the head and the row line between entries.
 */
@Component({
  selector: 'app-api-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="kunye">
      <h3 class="nf-label" [id]="id">
        Künye<span class="of" lang="en">
          · API
          @if (of()) {
            · <span class="of__name">{{ of() }}</span>
          }
        </span>
      </h3>
      <div class="scroll" role="region" tabindex="0" [attr.aria-labelledby]="id">
        <table>
          <thead>
            <tr>
              <th scope="col">Prop</th>
              <th scope="col">Tip</th>
              <th scope="col">Varsayılan</th>
              <th scope="col">Not</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row[0]) {
              <tr>
                <td class="mono strong" lang="en">{{ row[0] }}</td>
                <td class="mono" lang="en">{{ row[1] }}</td>
                <td class="mono muted" lang="en">{{ row[2] }}</td>
                <td class="muted">{{ row[3] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: `
    .kunye {
      margin-top: 72px;
    }
    h3 {
      color: var(--nf-text-secondary);
    }
    .of {
      color: var(--nf-text-tertiary);
    }
    /* An API name is code: its own case, in mono (NaifPageHeader, not NAIFPAGEHEADER). */
    .of__name {
      font-family: var(--nf-font-mono);
      text-transform: none;
      letter-spacing: 0;
    }
    .scroll {
      margin-top: 14px;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      height: 30px;
      padding: 0 16px 0 0;
      border-bottom: 1px solid var(--nf-line-rule);
      font: var(--nf-type-small);
      text-align: left;
      color: var(--nf-text-tertiary);
    }
    td {
      height: 38px;
      padding: 0 16px 0 0;
      border-bottom: 1px solid var(--nf-line-row);
      vertical-align: middle;
    }
    .mono {
      font: var(--nf-type-mono);
    }
    .strong {
      font-weight: 500;
    }
    .muted {
      color: var(--nf-text-secondary);
    }
  `,
})
export class ApiTable {
  private static next = 0;
  /** One id per table: a page carries several. */
  protected readonly id = `api-${ApiTable.next++}`;
  readonly rows = input.required<string[][]>();
  /** The component the table describes, when a page has several. */
  readonly of = input('');
}
