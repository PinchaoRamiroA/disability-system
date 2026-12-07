/**
 * Utilidad de exportación a PDF mediante ventana de impresión estilizada.
 * Permite guardar como PDF nativo desde el navegador sin dependencias externas.
 */

export interface ExportPdfColumn<T> {
    header: string
    accessor: keyof T | ((item: T) => string | number | boolean | null | undefined)
}

export interface ExportPdfOptions<T> {
    title: string
    subtitle?: string
    summary?: Array<{ label: string; value: string | number }>
    columns: ExportPdfColumn<T>[]
    items: T[]
}

function escapeHtml(value: unknown): string {
    if (value === null || value === undefined) return ''
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

export function exportToPdfPrint<T>(options: ExportPdfOptions<T>): boolean {
    if (typeof window === 'undefined') return false

    const printWindow = window.open('', '_blank', 'width=1024,height=768')
    if (!printWindow) {
        console.warn('El navegador bloqueó la ventana emergente de impresión PDF.')
        return false
    }

    const generatedAt = new Date().toLocaleString('es-CO', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })

    const summaryHtml =
        options.summary && options.summary.length > 0
            ? `<div class="summary-grid">${options.summary
                  .map(
                      (s) =>
                          `<div class="summary-card"><div class="summary-label">${escapeHtml(s.label)}</div><div class="summary-value">${escapeHtml(s.value)}</div></div>`
                  )
                  .join('')}</div>`
            : ''

    const headersHtml = options.columns
        .map((c) => `<th>${escapeHtml(c.header)}</th>`)
        .join('')

    const rowsHtml =
        options.items.length === 0
            ? `<tr><td colspan="${options.columns.length}" style="text-align:center;padding:24px;color:#64748b;">No hay registros para mostrar en este reporte.</td></tr>`
            : options.items
                  .map((item) => {
                      const cells = options.columns
                          .map((col) => {
                              const raw =
                                  typeof col.accessor === 'function'
                                      ? col.accessor(item)
                                      : item[col.accessor]
                              return `<td>${escapeHtml(raw)}</td>`
                          })
                          .join('')
                      return `<tr>${cells}</tr>`
                  })
                  .join('')

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8" />
    <title>${escapeHtml(options.title)}</title>
    <style>
        * { box-sizing: border-box; }
        body {
            font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            color: #0f172a;
            margin: 24px;
            font-size: 12px;
        }
        .header {
            border-bottom: 2px solid #1e293b;
            padding-bottom: 12px;
            margin-bottom: 16px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
        }
        .title { font-size: 20px; font-weight: 700; margin: 0; color: #0f172a; }
        .subtitle { font-size: 12px; color: #475569; margin: 4px 0 0; }
        .meta { font-size: 11px; color: #64748b; text-align: right; }
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 18px;
        }
        .summary-card {
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 10px 12px;
            background: #f8fafc;
        }
        .summary-label { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 600; }
        .summary-value { font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 4px; }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
        }
        th {
            background: #1e293b;
            color: #ffffff;
            text-align: left;
            padding: 8px 10px;
            font-size: 11px;
            font-weight: 600;
        }
        td {
            border-bottom: 1px solid #e2e8f0;
            padding: 7px 10px;
            font-size: 11px;
            color: #1e293b;
        }
        tr:nth-child(even) td { background: #f8fafc; }
        @media print {
            body { margin: 12px; }
            @page { size: landscape; margin: 12mm; }
        }
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h1 class="title">${escapeHtml(options.title)}</h1>
            ${options.subtitle ? `<p class="subtitle">${escapeHtml(options.subtitle)}</p>` : ''}
        </div>
        <div class="meta">
            <div>Disability System</div>
            <div>Generado: ${escapeHtml(generatedAt)}</div>
            <div>Registros: ${options.items.length}</div>
        </div>
    </div>
    ${summaryHtml}
    <table>
        <thead><tr>${headersHtml}</tr></thead>
        <tbody>${rowsHtml}</tbody>
    </table>
    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
        };
    </script>
</body>
</html>`

    printWindow.document.open()
    printWindow.document.write(html)
    printWindow.document.close()
    return true
}
