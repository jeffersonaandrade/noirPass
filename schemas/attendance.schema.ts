import { z } from 'zod'

export const attendanceStatusSchema = z.literal('INTERESTED')

export const createAttendanceSchema = z.object({}).default({})

export const updateAttendanceSchema = z.object({
  status: attendanceStatusSchema,
})

export const attendanceResponseSchema = z.object({
  id: z.string(),
  status: attendanceStatusSchema,
  ticket_code: z.string().nullable().optional(),
  checked_in: z.boolean().optional(),
  created_at: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  user: z.object({
    id: z.string(),
    name: z.string(),
  }).optional(),
  event: z.object({
    id: z.string(),
    title: z.string(),
    date: z.string()
  }).optional()
})

export type CreateAttendanceInput = z.infer<typeof createAttendanceSchema>
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>
export type AttendanceResponse = z.infer<typeof attendanceResponseSchema>
