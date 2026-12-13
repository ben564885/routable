/** Polaris page header: a small breadcrumb, then the title row with actions. */
export function PageHeader({ title, back, crumb, badge, actions }: { title: React.ReactNode; back?: string; crumb?: string; badge?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        {back && (
          <a href={back} className="grid size-7 place-items-center rounded-lg text-[#4a4a4a] transition hover:bg-black/[0.06]" aria-label={crumb ?? "Back"}>
            <svg viewBox="0 0 20 20" className="size-4" fill="currentColor"><path d="M11.78 4.72a.75.75 0 0 1 0 1.06L7.56 10l4.22 4.22a.75.75 0 1 1-1.06 1.06l-4.75-4.75a.75.75 0 0 1 0-1.06l4.75-4.75a.75.75 0 0 1 1.06 0Z" /></svg>
          </a>
        )}
        <h1 className="truncate text-[20px] font-[650] leading-7 tracking-[-0.01em] text-[#303030]">{title}</h1>
        {badge}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Kept for old call sites: the Shopify layout has its own top bar. */
export function TopBar(_: { icon: React.ElementType; crumbs: React.ReactNode[] }) {
  return null;
}
