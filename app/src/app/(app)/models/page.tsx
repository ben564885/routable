import { VendorLogo } from "../../vendor-logo";
import catalog from "../../../../../router/catalog.json";
import { PageHeader } from "../topbar";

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
    <>
      <PageHeader title="Routed models" />
      <div>
      <p className="max-w-2xl text-[13px] leading-5 text-[#616161]">
        Every speech-to-text model the Voxline router sends traffic to. This page reads <code className="rounded bg-black/[0.04] px-1.5 py-0.5 font-mono text-[13px]">router/catalog.json</code> on main, so an approved run shows here after Vercel redeploys.
      </p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {[["Models routed", String(rows.length)], ["Lowest price", `$${cheapest.toFixed(5)}/min`], ["Best WER", best]].map(([k, v]) => (
          <div key={k} className="p-card px-4 py-3">
            <div className="text-[13px] font-[550] text-[#616161]">{k}</div>
            <div className="mt-1 text-[20px] font-[650] tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      <div className="p-card mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead className="border-b border-[#ebebeb] bg-[#f7f7f7] text-left text-[12px] text-[#616161]">
            <tr>
              <th className="px-3 py-2 font-[550]">Model</th>
              <th className="px-3 py-2 font-[550]">Access</th>
              <th className="px-3 py-2 font-[550] text-right">Price / min</th>
              <th className="px-3 py-2 font-[550] text-right">WER</th>
              <th className="px-3 py-2 font-[550] text-right">p50 latency</th>
              <th className="px-3 py-2 font-[550] text-right">Added</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map((e) => (
              <tr key={e.id} id={e.id} className="scroll-mt-20 target:bg-[#fff8db] border-t border-[#ebebeb] first:border-0">
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2.5"><VendorLogo model={e.id} size={28} /><div>
                  <div className="font-[650]">{e.name}</div>
                  <div className="text-[12px] text-[#616161]">{e.id}</div>
                  </div></div>
                </td>
                <td className="px-3 py-2.5">
                  <span className="rounded-lg bg-[rgba(0,0,0,0.06)] px-2 py-0.5 text-[12px] font-[550] text-[#616161]">{e.access === "ai-gateway" ? "AI Gateway" : "Vendor API"}</span>
                </td>
                <td className="px-3 py-2.5 text-right">${e.pricePerMinute.toFixed(5)}</td>
                <td className="px-3 py-2.5 text-right">{e.bench ? `${(e.bench.wer * 100).toFixed(2)}%` : "–"}</td>
                <td className="px-3 py-2.5 text-right">{e.bench ? `${Math.round(e.bench.latencyP50Ms).toLocaleString()} ms` : "–"}</td>
                <td className="px-3 py-2.5 text-right text-[#616161]">{e.addedAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[12px] text-[#8a8a8a]">Benchmark: 20 LibriSpeech test-clean clips (CC BY 4.0), the same clips for every model. Voxline is a fictional company.</p>
      </div>
    </>
  );
}
