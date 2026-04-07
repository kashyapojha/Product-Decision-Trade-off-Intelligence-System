export type ComparisonRow = {
  factor: string
  values: Record<string, string | number | null | undefined>
}

export type ComparisonTableProps = {
  data: ComparisonRow[]
  caption?: string
}

function formatCell(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

export function ComparisonTable({ data, caption }: ComparisonTableProps) {
  const options = Array.from(
    new Set(data.flatMap((row) => Object.keys(row.values ?? {}))),
  )

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Comparison</h2>
        {caption ? <div className="text-sm text-slate-400">{caption}</div> : null}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-[720px] w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-slate-950/60 px-3 py-2 font-semibold text-slate-200">
                Factor
              </th>
              {options.map((opt) => (
                <th
                  key={opt}
                  className="px-3 py-2 font-semibold text-slate-200"
                >
                  {opt}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr
                key={row.factor}
                className={idx % 2 === 0 ? 'bg-slate-950/10' : undefined}
              >
                <td className="sticky left-0 z-10 bg-slate-950/60 px-3 py-2 font-medium text-slate-200">
                  {row.factor}
                </td>
                {options.map((opt) => (
                  <td key={opt} className="px-3 py-2 text-slate-300">
                    {formatCell(row.values?.[opt])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

