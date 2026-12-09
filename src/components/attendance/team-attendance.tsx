import Link from "next/link"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatMinutes } from "@/lib/duration"
import { formatDays } from "@/lib/leave-days"
import type { PersonAttendance } from "@/server/modules/attendance/queries"

export function TeamAttendance({ people, month }: { people: PersonAttendance[]; month: string }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <caption className="sr-only">Attendance by person</caption>
        <TableHeader className="bg-muted/40">
          <TableRow>
            <TableHead>Person</TableHead>
            <TableHead className="text-right">Present</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Hours</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Leave</TableHead>
            <TableHead className="text-right">Absent</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {people.map((person) => (
            <TableRow key={person.userId}>
              <TableCell className="font-medium">
                <Link href={`/people/${person.userId}/leave?month=${month}`} className="hover:underline">
                  {person.name}
                </Link>
              </TableCell>
              <TableCell className="text-right tabular-nums">{person.summary.presentDays}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatMinutes(person.summary.workedMinutes)}</TableCell>
              <TableCell className="hidden text-right tabular-nums sm:table-cell">{formatDays(person.summary.leaveDays)}</TableCell>
              <TableCell className={`text-right tabular-nums ${person.summary.absentDays > 0 ? "font-medium text-destructive" : ""}`}>{person.summary.absentDays}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
