"use server"

import { and, eq, isNull } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { todayIso } from "@/lib/dates"
import { db } from "@/server/db"
import { attendance } from "@/server/db/schema"
import { action } from "@/server/lib/action"
import { AppError } from "@/server/lib/errors"

function revalidateAttendance() {
  revalidatePath("/attendance", "layout")
  revalidatePath("/people", "layout")
}

export const checkIn = action({
  schema: z.object({}),
  permission: "dashboard:view",
  module: "leave",
  handler: async (_input, { user }) => {
    const [created] = await db
      .insert(attendance)
      .values({ userId: user.id, workDate: todayIso(), checkInAt: new Date() })
      .onConflictDoNothing()
      .returning({ checkInAt: attendance.checkInAt })
    if (!created) throw new AppError("You have already checked in today.", "CONFLICT")
    revalidateAttendance()
    return created
  },
})

export const checkOut = action({
  schema: z.object({}),
  permission: "dashboard:view",
  module: "leave",
  handler: async (_input, { user }) => {
    const [updated] = await db
      .update(attendance)
      .set({ checkOutAt: new Date() })
      .where(and(eq(attendance.userId, user.id), eq(attendance.workDate, todayIso()), isNull(attendance.checkOutAt)))
      .returning({ checkOutAt: attendance.checkOutAt })
    if (!updated) throw new AppError("Check in first. You can check out once a day, after checking in.", "CONFLICT")
    revalidateAttendance()
    return updated
  },
})
