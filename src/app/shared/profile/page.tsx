import { requireAuth } from "@/lib/auth-helpers";
import { redirect } from "next/navigation";
import ProfileClientView from "./ProfileClientView";
import { prisma } from "@/lib/dal/catalog";

export default async function ProfilePage() {
  const session = await requireAuth();
  
  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id }
  });

  return (
    <div className="p-4 md:p-8">
      <ProfileClientView initialUser={JSON.parse(JSON.stringify(user))} />
    </div>
  );
}

