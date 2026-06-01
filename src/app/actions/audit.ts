'use server';

import { prisma } from "@/lib/dal/catalog";
import { requireRole } from "@/lib/auth-helpers";
import { z } from "zod";

const SectionSchema = z.string().min(1).max(100).optional();
const NoteSchema = z.object({
  authorName: z.string().min(2).max(100),
  section: z.string().min(1).max(100),
  content: z.string().min(10).max(5000),
});

// Obtener notas de auditor�a �?" requiere rol ADMIN
export async function getAuditNotes(section?: string) {
  await requireRole(['ADMIN']);
  try {
    const validSection = SectionSchema.parse(section);
    const where: Record<string, string> = {};
    if (validSection) where.section = validSection;

    const notes = await prisma.auditNote.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return { success: true, notes };
  } catch {
    return { success: false, error: "Error al obtener notas" };
  }
}

// Crear nota de auditor�a �?" requiere rol ADMIN
export async function createAuditNote(
  authorName: string,
  section: string,
  content: string
) {
  const session = await requireRole(['ADMIN']);
  try {
    const validated = NoteSchema.parse({ authorName, section, content });

    const note = await prisma.auditNote.create({
      data: {
        authorName: validated.authorName,
        section: validated.section,
        content: validated.content,
      },
    });

    return { success: true, note };
  } catch {
    return { success: false, error: "Error al crear nota de auditor�a" };
  }
}

