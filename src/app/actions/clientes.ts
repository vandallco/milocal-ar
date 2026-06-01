'use server';

import { requireAuth, requireRole } from '@/lib/auth-helpers';
import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { serialize } from "@/lib/serialize";
import { ClientSchema } from "@/lib/validations/client.schema";


// Verify session helper
async function getMinoristaId() {
  const session = await requireRole('MINORISTA');
  return session.user.id;
}

export async function getClientes() {
  const retailerId = await getMinoristaId();
  return await prisma.customer.findMany({
    take: 25,
    where: { retailerId },
    orderBy: { name: 'asc' },

    include: {
      purchases: {
        take: 3,
        orderBy: { createdAt: 'desc' }
      }
    }
  });
}

export async function addCliente(data: { name: string, phone?: string }) {
  const retailerId = await getMinoristaId();
  // Validaciones Zod (P26)
  const validated = ClientSchema.safeParse(data);
  if (!validated.success) {
    throw new Error(validated.error.issues[0].message);
  }

  const validatedData = validated.data;

  const customer = await prisma.customer.create({
    data: {
      retailerId,
      name: validatedData.name,
      phone: validatedData.phone || null
    }
  });

  revalidatePath('/minorista/clientes');
  return { success: true, customerId: customer.id };
}

