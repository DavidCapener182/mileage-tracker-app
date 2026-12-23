"use client"

import { useState } from "react"
import * as Popover from "@radix-ui/react-popover"
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import {
  getClaimMonthRangeLabel,
  getCurrentClaimMonthKey,
  getMonthLabel,
  shiftMonth,
} from "@/lib/mileage/date-ranges"

const months = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"))

export function ClaimPeriodSwitcher({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const select = (value: string) => {
    onChange(value)
    setOpen(false)
  }

  return (
    <div className="flex flex-col items-start gap-x-4 gap-y-1 text-white sm:flex-row sm:flex-wrap sm:items-center">
      <div className="flex items-center rounded-[10px] border border-white/20 bg-[#26564d] sm:bg-white/10">
        <button
          className="icon-btn size-9 min-h-10 text-white sm:size-10 hover:bg-white/10 hover:text-white focus-visible:outline-white"
          aria-label="Previous claim period"
          onClick={() => onChange(shiftMonth(month, -1))}
        >
          <ChevronLeft />
        </button>
        <Popover.Root
          open={open}
          onOpenChange={(next) => {
            if (next) setYear(Number(month.slice(0, 4)))
            setOpen(next)
          }}
        >
          <Popover.Trigger className="inline-flex min-h-10 min-w-[7.25rem] sm:min-w-[10.75rem] items-center justify-center gap-2 px-2 text-sm font-semibold hover:bg-white/10 focus-visible:outline-white">
            <CalendarDays aria-hidden className="hidden size-4 sm:block" />
            {getMonthLabel(month)}
            <ChevronDown aria-hidden className="hidden size-4 sm:block" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="center"
              sideOffset={8}
              collisionPadding={12}
              className="menu-surface w-[min(21rem,calc(100vw-1.5rem))] p-3"
              aria-label="Choose claim period"
            >
              <div className="mb-1 flex items-center justify-between font-bold">
                <button
                  className="icon-btn"
                  aria-label="Previous year"
                  onClick={() => setYear(year - 1)}
                  disabled={year <= 1000}
                >
                  <ChevronLeft />
                </button>
                {year}
                <button
                  className="icon-btn"
                  aria-label="Next year"
                  onClick={() => setYear(year + 1)}
                  disabled={year >= 9999}
                >
                  <ChevronRight />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {months.map((number) => {
                  const value = `${year}-${number}`
                  const label = getMonthLabel(value)
                  return (
                    <button
                      key={number}
                      aria-label={label}
                      aria-pressed={month === value}
                      className="min-h-10 rounded-lg text-[13px] font-medium hover:bg-mist aria-pressed:bg-pine aria-pressed:text-white"
                      onClick={() => select(value)}
                    >
                      {label.split(" ")[0]}
                    </button>
                  )
                })}
              </div>
              <button
                className="action action-ghost mt-2 w-full text-pine"
                onClick={() => select(getCurrentClaimMonthKey())}
              >
                Current claim period
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <button
          className="icon-btn size-9 min-h-10 text-white sm:size-10 hover:bg-white/10 hover:text-white focus-visible:outline-white"
          aria-label="Next claim period"
          onClick={() => onChange(shiftMonth(month, 1))}
        >
          <ChevronRight />
        </button>
      </div>
      <span className="text-xs font-medium text-[#d0e7dc] sm:text-[13px]" aria-live="polite">
        {getClaimMonthRangeLabel(month)}
      </span>
    </div>
  )
}
