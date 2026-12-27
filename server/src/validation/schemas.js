import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const isoTime = z.string().regex(/^\d{2}:\d{2}$/, "Expected HH:MM");
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Expected a hex color");

export const signupSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).max(500),
});

export const oauthSchema = z.object({
  idToken: z.string().min(1).max(4000),
});

export const eventCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  start: isoDate,
  end: isoDate,
  startTime: isoTime,
  endTime: isoTime,
  color: hexColor,
  notes: z.array(z.string().max(2000)).max(200).optional().default([]),
});

export const eventUpdateSchema = eventCreateSchema.partial();

export const dayNoteSchema = z.object({
  date: isoDate,
  hour: z.number().int().min(0).max(23),
  text: z.string().max(5000),
});

export const weekMemoSchema = z.object({
  date: isoDate,
  text: z.string().max(5000),
});

export const goalQuerySchema = z.object({
  date: isoDate.optional(),
});

export const goalCreateSchema = z.object({
  date: isoDate.optional(),
  text: z.string().trim().max(500).optional().default(""),
  position: z.number().int().min(0).optional().default(0),
});

export const goalUpdateSchema = z.object({
  text: z.string().trim().max(500).optional(),
  completed: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
});

export const thoughtSchema = z.object({
  date: isoDate,
  text: z.string().max(20000).optional().default(""),
  open: z.boolean().optional().default(true),
});
