'use server';

import { prisma } from "@/lib/dal/catalog";
import { revalidatePath } from "next/cache";
import { uploadImage } from "@/lib/supabaseStorage";
import { requireAuth } from "@/lib/auth-helpers";
import { ProfileUpdateSchema } from "@/lib/validations/profile.schema";
import { awardMilestonePoints } from "./growth";
import { checkRateLimit, profileUpdateLimit } from "@/lib/ratelimit";

const ALLOWED_FIELDS = [
  "storeName", "address", "city", "whatsappNumber", "latitude", "longitude", 
  "storefrontImageUrl", "cuit", "cityId", "provinceId", "defaultDeliveryRadius", 
  "offersDelivery", "deliveryCost", "street", "streetNumber", "block", "apartment", "description"
];

export async function updateUserProfile(formData: FormData) {
  try {
    const session = await requireAuth();
    const userId = session.user.id;

    // Aplicar rate limiting
    const rateCheck = await checkRateLimit(userId, profileUpdateLimit);
    if (!rateCheck.success) {
      return { success: false, error: rateCheck.error || 'Demasiadas actualizaciones de perfil. Intente de nuevo más tarde.' };
    }
    
    // Preparar objeto de datos desde FormData
    const rawData: any = {};
    formData.forEach((value, key) => {
      if (key !== "imageFile") {
        if (["latitude", "longitude", "deliveryCost", "defaultDeliveryRadius"].includes(key)) {
          rawData[key] = value ? Number(value) : undefined;
        } else {
          rawData[key] = value;
        }
      }
    });

    const validated = ProfileUpdateSchema.safeParse(rawData);
    if (!validated.success) {
      return { success: false, error: validated.error.issues[0].message };
    }
    
    const updateData = validated.data;
    
    // Manejo de imagen
    const imageFile = formData.get("imageFile") as File | null;
    if (imageFile && imageFile.size > 0) {
      updateData.storefrontImageUrl = await uploadImage(imageFile, 'storefronts');
    }

    const updated = await prisma.userProfile.update({
      where: { id: userId },
      data: updateData
    });

    const { invalidateCache } = await import("@/lib/redis");
    await invalidateCache(`profile:${userId}`);

    revalidatePath("/shared/profile");

    // P20: Verificar Hito "Perfil Completo"
    const requiredFields = [
      'storeName', 'whatsappNumber', 'city', 'address', 'cuit', 
      'storefrontImageUrl', 'cityId', 'provinceId', 'street', 'streetNumber'
    ];
    const isComplete = requiredFields.every(field => !!(updated as any)[field]);
    
    if (isComplete) {
      await awardMilestonePoints(userId, 'PROFILE_COMPLETED');
    }

    return { success: true, user: JSON.parse(JSON.stringify(updated)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserProfile() {
  const session = await requireAuth();
  const userId = session.user.id;

  const { getCache, setCache } = await import("@/lib/redis");
  const cacheKey = `profile:${userId}`;
  const cached = await getCache<any>(cacheKey);
  if (cached) return cached;
  
  const profile = await prisma.userProfile.findUnique({ where: { id: userId } });
  if (profile) await setCache(cacheKey, profile, 300);
  return profile;
}

