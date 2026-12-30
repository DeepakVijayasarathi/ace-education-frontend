import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { toneForText } from "@/lib/pageTone";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary/10 text-primary",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border text-foreground",
        success: "border-transparent bg-success/15 text-success",
        warning: "border-transparent bg-warning/20 text-warning-foreground",
        destructive: "border-transparent bg-destructive/10 text-destructive",
        muted: "border-transparent bg-muted text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  // Outline badges carry labels (type, department, stage...): colour them by their text.
  const tone =
    variant === "outline"
      ? toneForText(React.Children.toArray(props.children).filter((c) => typeof c === "string").join(""))
      : undefined;
  return <div data-tone={tone} className={cn(badgeVariants({ variant, className }), tone !== undefined && "tone-soft")} {...props} />;
}

export { Badge, badgeVariants };
