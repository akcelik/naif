import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The prop table of a component page: name, type, default, note. */
@Component({
  selector: 'app-api-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="api" [attr.aria-labelledby]="id">
      <h2 [id]="id">API{{ of() ? ' · ' + of() : '' }}</h2>
      <div class="sheet">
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
                <td class="mono strong">{{ row[0] }}</td>
                <td class="mono">{{ row[1] }}</td>
                <td class="mono muted">{{ row[2] }}</td>
                <td class="muted">{{ row[3] }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: `
    .api {
      margin-top: 56px;
    }
    h2 {
      margin: 0 0 14px;
      font: var(--nf-type-section);
      letter-spacing: var(--nf-type-section-tracking);
    }
    .sheet {
      border: 1px solid var(--nf-line-frame);
      background: var(--nf-surface-sheet);
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th {
      height: 34px;
      padding: 0 11px;
      background: var(--nf-surface-band);
      border-bottom: 1px solid var(--nf-line-row);
      font: var(--nf-type-label);
      letter-spacing: var(--nf-type-label-tracking);
      text-transform: uppercase;
      text-align: left;
      color: var(--nf-text-tertiary);
    }
    td {
      height: 38px;
      padding: 0 11px;
      border-bottom: 1px solid var(--nf-line-row);
    }
    tbody tr:last-child td {
      border-bottom: 0;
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
