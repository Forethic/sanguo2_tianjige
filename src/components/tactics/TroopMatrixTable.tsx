import type { TroopCounterInfo } from "../../types/encyclopedia";

export function counterCellStyle(score: number): string {
  if (score >= 30) return "bg-[#193F27] text-[#7CE8A8] font-bold";
  if (score > 0) return "bg-[#152E1F] text-[#B3F5CE]";
  if (score <= -30) return "bg-[#461A1A] text-[#FF9990] font-bold";
  if (score < 0) return "bg-[#311616] text-[#FDB4AE]";
  return "bg-surface-base text-ink-muted";
}

interface TroopMatrixTableProps {
  troops: TroopCounterInfo[];
  compact?: boolean;
  selectedTroopName?: string;
  onSelectTroop?: (name: string) => void;
}

export function TroopMatrixTable({
  troops,
  compact = false,
  selectedTroopName,
  onSelectTroop,
}: TroopMatrixTableProps) {
  if (compact) {
    return (
      <div className="card-surface rounded-xl p-3 space-y-2">
        <div className="font-serif-cn text-xs font-bold text-gold-bright">
          十三兵种全盘相克表（可左右滑动）
        </div>
        <div className="overflow-x-auto">
          <table className="border-collapse text-[10px] font-mono">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-surface-card px-1.5 py-1 text-left text-gold-bright">
                  我\敌
                </th>
                {troops.map((t) => (
                  <th
                    key={t.troopName}
                    className="px-1 py-1 text-ink-secondary whitespace-nowrap"
                  >
                    {t.shortName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {troops.map((row) => (
                <tr key={row.troopName}>
                  <td className="sticky left-0 z-10 border-t border-border-subtle bg-surface-card px-1.5 py-1 font-sans font-semibold text-ink-primary whitespace-nowrap">
                    {row.shortName}
                  </td>
                  {troops.map((col) => {
                    const self = row.troopName === col.troopName;
                    const score = self ? 0 : row.advantageMatrix[col.troopName] ?? 0;
                    return (
                      <td
                        key={col.troopName}
                        className={`border border-[#2A221A] px-1 py-1 text-center ${
                          self
                            ? "bg-surface-base text-[#8C7E6C]"
                            : counterCellStyle(score)
                        }`}
                      >
                        {self ? "—" : score > 0 ? `+${score}` : score}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="card-surface overflow-x-auto rounded-xl p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif-cn text-base font-bold text-gold-bright">
          《三国群英传2》十三兵种 13×13 全盘胜率加成矩阵（行＝我方，列＝敌方）
        </h2>
        <span className="text-xs text-ink-secondary">
          正数翠绿为克制优势，负数绯红为受制劣势
        </span>
      </div>
      <table className="w-full border-collapse text-center text-xs font-mono">
        <thead>
          <tr>
            <th className="border border-border-subtle bg-surface-base px-3 py-2 text-left font-sans text-gold-bright">
              我方 \ 敌方
            </th>
            {troops.map((t) => (
              <th
                key={t.troopName}
                className="border border-border-subtle bg-surface-base px-2 py-2 font-sans text-ink-secondary"
              >
                {t.shortName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {troops.map((row) => {
            const isSel = selectedTroopName === row.troopName;
            return (
              <tr
                key={row.troopName}
                onClick={() => onSelectTroop?.(row.troopName)}
                className={`cursor-pointer transition-all hover:brightness-110 ${
                  isSel ? "ring-1 ring-inset ring-gold" : ""
                }`}
              >
                <td
                  className={`border border-border-subtle px-3 py-2 text-left font-sans font-bold whitespace-nowrap ${
                    isSel
                      ? "bg-surface-active text-gold-bright"
                      : "bg-surface-panel text-ink-primary"
                  }`}
                >
                  {row.troopName}
                </td>
                {troops.map((col) => {
                  const self = row.troopName === col.troopName;
                  const score = self ? 0 : row.advantageMatrix[col.troopName] ?? 0;
                  return (
                    <td
                      key={col.troopName}
                      title={
                        self
                          ? `${row.troopName} 对自身`
                          : `我方【${row.troopName}】对阵 敌方【${col.troopName}】: ${
                              score > 0 ? `+${score}%` : `${score}%`
                            }`
                      }
                      className={`border border-[#2C241D] px-2 py-2 ${
                        self
                          ? "bg-surface-base text-[#8C7E6C]"
                          : counterCellStyle(score)
                      }`}
                    >
                      {self ? "—" : score > 0 ? `+${score}` : score}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
