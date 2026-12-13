import catalog from "../../../../router/catalog.json";

type Entry = {
  id: string;
  vendor: string;
  name: string;
  access: string;
  pricePerMinute: number;
  languages: string[];
  status: string;
  bench?: { wer: number; latencyP50Ms: number; clips: number; date: string };
  addedAt: string;
};

export const metadata = { title: "Routed models · Routable" };

export default function Models() {
  const rows = (catalog as Entry[]).filter((e) => e.status !== "retired").sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  const cheapest = Math.min(...rows.map((r) => r.pricePerMinute));
  const wers = rows.filter((r) => r.bench).map((r) => r.bench!.wer);
  const best = wers.length ? `${(Math.min(...wers) * 100).toFixed(2)}%` : "–";
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-12">
      <h1 className="font-display text-4xl font-bold tracking-[-0.045em]">Routed models</h1>
      <p className="mt-2 max-w-2xl text-[15px] text-[#2a2748]/70">
        Every speech-to-text model the Voxline router sends traffic to. This page reads <code className="rounded bg-black/[0.04] px-1.5 py-0.5 font-mono text-[13px]">router/catalog.json</code> on main, so an approved run shows up here after Vercel redeploys.
      </p>

      <div className="mt-8 grid grid-cols-3 gap-3">
        {[["Models routed", String(rows.length)], ["Lowest price", `$${cheapest.toFixed(5)}/min`], ["Best WER", best]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-black/[0.07] bg-[#f6f6fb] px-5 py-4">
            <div className="text-[13px] text-[#16132e]/55">{k}</div>
            <div className="font-display mt-1 text-2xl font-bold tracking-[-0.03em] tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-black/[0.07] bg-white shadow-[0_1px_2px_rgba(22,19,46,0.04)]">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-black/[0.06] bg-[#fafafd] text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-[#16132e]/45">
            <tr>
              <th className="px-5 py-3">Model</th>
              <th className="px-5 py-3">Access</th>
              <th className="px-5 py-3 text-right">Price / min</th>
              <th className="px-5 py-3 text-right">WER</th>
              <th className="px-5 py-3 text-right">p50 latency</th>
              <th className="px-5 py-3 text-right">Added</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((e) => (
              <tr key={e.id} className="border-t border-black/[0.05] first:border-0">
                <td className="px-5 py-4">
                  <div className="font-display font-semibold">{e.name}</div>
                  <div className="font-mono text-xs text-[#16132e]/45">{e.id}</div>
                </td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-black/[0.04] px-2 py-0.5 text-xs font-medium text-[#16132e]/70">{e.access === "ai-gateway" ? "AI Gateway" : "Vendor API"}</span>
                </td>
                <td className="px-5 py-4 text-right">${e.pricePerMinute.toFixed(5)}</td>
                <td className="px-5 py-4 text-right">{e.bench ? `${(e.bench.wer * 100).toFixed(2)}%` : "–"}</td>
                <td className="px-5 py-4 text-right">{e.bench ? `${Math.round(e.bench.latencyP50Ms).toLocaleString()} ms` : "–"}</td>
                <td className="px-5 py-4 text-right text-[#16132e]/55">{e.addedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-[#16132e]/40">Benchmark: 20 LibriSpeech test-clean clips (CC BY 4.0), the same clips for every model. Voxline is a fictional company.</p>
    </main>
  );
}
