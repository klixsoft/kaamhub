import { addMonths } from "./dates"

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function parseMonth(value: string | string[] | undefined, fallback: string): string {
  return typeof value === "string" && MONTH.test(value) ? value : fallback
}

export function shiftMonth(month: string, months: number): string {
  return addMonths(`${month}-01`, months).slice(0, 7)
}

export function monthLabel(month: string): string {
  return new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`))
}
