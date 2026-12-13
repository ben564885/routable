import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* shadcn/ui Badge. */
export const badgeVariants = cva("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ring-1 ring-inset", {
  variants: {
    tone: {
      neutral: "bg-black/[0.03] text-[#16132e]/70 ring-black/[0.08]",
      amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
      green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      blue: "bg-[#eef0ff] text-[#3b3fb8] ring-[#5b5fe0]/20",
      red: "bg-rose-50 text-rose-700 ring-rose-600/20",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
