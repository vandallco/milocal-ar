import { requireAuth } from "@/lib/auth-helpers";
import { prisma } from "@/lib/dal/catalog";
import CategoryExplorerView from "./CategoryExplorerView";
import { Suspense } from "react";

export const dynamic = 'force-dynamic';

export default async function CategoryExplorerPage() {
  const session = await requireAuth();
  const userId = session.user.id;

  const userProfile = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { latitude: true, longitude: true }
  });

  const userCoords = userProfile?.latitude && userProfile?.longitude 
    ? { lat: Number(userProfile.latitude), lng: Number(userProfile.longitude) } 
    : null;

  return (
    <Suspense fallback={<div className="p-20 text-center animate-pulse font-black uppercase text-slate-400">Cargando explorador...</div>}>
      <CategoryExplorerView 
        userCoords={userCoords} 
        buyerId={userId} 
      />
    </Suspense>
  );
}

