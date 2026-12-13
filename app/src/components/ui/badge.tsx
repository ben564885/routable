import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* shadcn/ui Badge API, with Polaris badge colors. */
export const badgeVariants = cva("inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-0.5 text-[12px] font-[550] leading-4", {
  variants: {
    tone: {
      neutral: "bg-[rgba(0,0,0,0.06)] text-[#616161]",
      amber: "bg-[#ffd6a4] text-[#5e4200]",
      green: "bg-[#affebf] text-[#014b40]",
      blue: "bg-[#e0f0ff] text-[#00527c]",
      red: "bg-[#fed1d7] text-[#8e0b21]",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ className, tone, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
