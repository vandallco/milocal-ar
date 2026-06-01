"use client"

import * as React from "react"
import { motion } from "framer-motion"

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
}

export function Switch({ checked, onCheckedChange, disabled, className = "" }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onCheckedChange(!checked)}
      className={`
        relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full 
        transition-colors focus-visible:outline-none focus-visible:ring-2 
        focus-visible:ring-slate-400 focus-visible:ring-offset-2 
        disabled:cursor-not-allowed disabled:opacity-50
        ${checked ? "bg-emerald-500" : "bg-slate-200"}
        ${className}
      `}
    >
      <motion.span
        initial={false}
        animate={{ x: checked ? 20 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className={`
          pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0
        `}
      />
    </button>
  )
}

