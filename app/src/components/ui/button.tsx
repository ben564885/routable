import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* shadcn/ui Button, in the Routable palette. */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[13px] font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#5b5fe0]/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-[#16132e] text-white shadow-sm hover:bg-[#2a2550]",
        outline: "border border-black/[0.09] bg-white text-[#16132e] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-black/[0.03]",
        ghost: "text-[#16132e]/70 hover:bg-black/[0.04] hover:text-[#16132e]",
        secondary: "bg-black/[0.04] text-[#16132e] hover:bg-black/[0.07]",
      },
      size: { default: "h-9 px-3.5", sm: "h-8 px-3", lg: "h-11 px-5 text-[14px]", icon: "size-8" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
