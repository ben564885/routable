import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/* shadcn/ui Button API, styled as a Polaris button. */
export const buttonVariants = cva("[&_svg]:size-4 [&_svg]:shrink-0", {
  variants: {
    variant: { default: "p-btn-primary", outline: "p-btn", ghost: "p-btn !shadow-none !bg-transparent hover:!bg-black/[0.05]", secondary: "p-btn" },
    size: { default: "", sm: "", lg: "!h-9 !px-4 !text-[13px]", icon: "!w-7 !px-0" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

export function Button({ className, variant, size, ...props }: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
