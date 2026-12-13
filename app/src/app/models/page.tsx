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
  return (
    <main className="mx-auto max-w-5xl px-5 pb-24 pt-28">
      <h1 className="font-display text-4xl font-bold tracking-[-0.04em] sm:text-5xl">Routed models</h1>
      <p className="mt-3 max-w-2xl text-white/60">
        Every speech-to-text model the Voxline router sends traffic to. This page reads <code className="font-mono text-white/80">router/catalog.json</code> on main, so a merged Routable PR shows up here after the redeploy.
      </p>
      <div className="mt-10 overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
            <tr>
              <th className="px-4 py-3">Model</th>
              <th className="px-4 py-3">Access</th>
              <th className="px-4 py-3 text-right">Price / min</th>
              <th className="px-4 py-3 text-right">WER</th>
              <th className="px-4 py-3 text-right">p50 latency</th>
              <th className="px-4 py-3 text-right">Added</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((e) => (
              <tr key={e.id} className="border-t border-white/[0.06]">
                <td className="px-4 py-4">
                  <div className="font-medium text-white">{e.name}</div>
                  <div className="font-mono text-xs text-white/45">{e.id}</div>
                </td>
                <td className="px-4 py-4 text-white/70">{e.access === "ai-gateway" ? "AI Gateway" : "Vendor API"}</td>
                <td className="px-4 py-4 text-right">${e.pricePerMinute.toFixed(5)}</td>
                <td className="px-4 py-4 text-right">{e.bench ? `${(e.bench.wer * 100).toFixed(2)}%` : "–"}</td>
                <td className="px-4 py-4 text-right">{e.bench ? `${Math.round(e.bench.latencyP50Ms)} ms` : "–"}</td>
                <td className="px-4 py-4 text-right text-white/60">{e.addedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-xs text-white/40">Benchmark: 20 LibriSpeech test-clean clips (CC BY 4.0). Voxline is a fictional company for this demo.</p>
    </main>
  );
}
