import { Search } from "lucide-react";

/** The bar at the top of the white panel: where you are, and a search box. */
export function TopBar({ icon: Icon, crumbs }: { icon: React.ElementType; crumbs: React.ReactNode[] }) {
  return (
    <div className="flex h-[60px] items-center justify-between gap-4 border-b border-black/[0.06] px-6">
      <div className="flex min-w-0 items-center gap-2.5 text-[14.5px]">
        <Icon className="size-[18px] shrink-0 text-[#16132e]/55" strokeWidth={1.8} />
        {crumbs.map((c, i) => (
          <span key={i} className={i === crumbs.length - 1 ? "truncate font-medium text-[#16132e]" : "text-[#16132e]/50"}>
            {i > 0 && <span className="mr-2.5 text-[#16132e]/25">·</span>}
            {c}
          </span>
        ))}
      </div>
      <label className="hidden h-9 w-64 items-center gap-2 rounded-xl border border-black/[0.08] px-3 text-[14px] text-[#16132e]/40 shadow-[0_1px_2px_rgba(0,0,0,0.03)] md:flex">
        <Search className="size-4" strokeWidth={1.8} />
        <input placeholder="Search" className="w-full bg-transparent text-[#16132e] outline-none placeholder:text-[#16132e]/40" />
      </label>
    </div>
  );
}
