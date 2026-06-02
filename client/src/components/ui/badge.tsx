import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Small status/category pill. Tones are a fixed semantic palette: teal = brand /
// active, green = success/approved, amber = waiting/pending, red = rejected,
// neutral = inert. Kept independent of the --primary token so status colour
// never shifts with the accent theme.
const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      tone: {
        teal: "bg-teal-100 text-teal-800",
        green: "bg-green-100 text-green-800",
        amber: "bg-amber-100 text-amber-800",
        red: "bg-red-100 text-red-800",
        neutral: "bg-muted text-muted-foreground",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
)

function Badge({
  className,
  tone,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ tone }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
