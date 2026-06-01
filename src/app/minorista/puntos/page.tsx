import React from 'react';
import { requireAuth } from '@/lib/auth-helpers';
import { prisma } from '@/lib/dal/catalog';
import PointsDashboard from '@/components/minorista/PointsDashboard';
import ReferralSection from '@/components/minorista/ReferralSection';
import { Coins, History, TrendingUp, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const dynamic = 'force-dynamic';

/**
 * FIX-22d: Página de Fidelización MiLocal.Ar
 */
export default async function PointsPage() {
  const session = await requireAuth();
  
  const user = await prisma.userProfile.findUnique({
    where: { id: session.user.id },
    select: { 
      loyaltyPoints: true, 
      loyaltyTier: true, 
      referralCode: true,
      _count: { select: { referrals: true } }
    }
  });

  const history = await prisma.pointsLedger.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 10
  });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-10 space-y-10 antialiased">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">
            Fidelización <span className="text-[#7CB9E8]">& Recompensas</span>
          </h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-2">
            Beneficios exclusivos para minoristas MiLocal.Ar
          </p>
        </div>
      </header>

      <Tabs defaultValue="points" className="space-y-10">
        <TabsList className="bg-white border border-slate-100 p-1 rounded-2xl h-auto self-start">
          <TabsTrigger 
            value="points" 
            className="rounded-xl px-8 py-3 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#7CB9E8] data-[state=active]:text-[#00275B]"
          >
            <Coins className="w-4 h-4 mr-2" /> Mis Puntos
          </TabsTrigger>
          <TabsTrigger 
            value="referrals" 
            className="rounded-xl px-8 py-3 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#7CB9E8] data-[state=active]:text-[#00275B]"
          >
            <Users className="w-4 h-4 mr-2" /> Programa de Referidos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="points" className="space-y-10 focus-visible:outline-none">
          <PointsDashboard initialPoints={user?.loyaltyPoints || 0} userId={session.user.id} />

          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-3">
                 <History className="text-[#7CB9E8]" /> Historial de Puntos
              </h3>
            </div>

            <Card className="rounded-[2.5rem] border-none shadow-sm overflow-hidden bg-white">
               <div className="divide-y divide-slate-50">
                 {history.length === 0 ? (
                    <div className="p-20 text-center text-slate-300 font-black uppercase text-xs tracking-widest italic">
                      Aún no tienes movimientos de puntos
                    </div>
                 ) : history.map((item) => (
                    <div key={item.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                       <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${item.points > 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                             {item.points > 0 ? '+' : ''}{item.points}
                          </div>
                          <div>
                             <p className="text-xs font-black text-slate-900 uppercase tracking-tight">
                                {item.reason === 'ORDER_COMPLETED' ? 'Compra Realizada' : 
                                 item.reason === 'REDEMPTION' ? 'Canje de Puntos' : 
                                 item.reason === 'REFERRAL' ? 'Bono Referido' : item.reason}
                             </p>
                             <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                {new Date(item.createdAt).toLocaleDateString()}
                             </p>
                          </div>
                       </div>
                       <TrendingUp size={16} className={item.points > 0 ? 'text-emerald-200' : 'text-rose-200'} />
                    </div>
                 ))}
               </div>
            </Card>
          </section>
        </TabsContent>

        <TabsContent value="referrals" className="focus-visible:outline-none">
          <ReferralSection 
            referralCode={user?.referralCode || null} 
            referralCount={user?._count?.referrals || 0} 
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

