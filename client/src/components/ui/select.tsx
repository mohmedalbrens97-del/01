import * as React from "react"

import { cn } from "@/lib/utils"

// Native <select> styled to match the Input primitive. Kept as a real <select>
// (not a custom dropdown) so it stays accessible and keeps native form semantics.
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none",
        className
      )}
      {...props}
    />
  )
}

export { Select }
