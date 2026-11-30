"use client";
import useSupportCenter from '@/hooks/cinema/suporte/use-support-center';
import {useSession} from '@/hooks/auth/use-session';
import SupportHeader from './support-header';
import SupportFaq from './support-faq';
import SupportWorkspace from './support-workspace';
import styles from './support-cinema.module.css';
export default function SupportCenter({ initialId, area = 'cinema' }){
 const {faq,...header}=useSupportCenter(area),session=useSession();
 return (
  <main className={styles.page}>
   <SupportHeader {...header} area={area} session={session} />
   <SupportFaq {...faq} query={header.search} />
   {session.user?.role === 'CLIENTE' && (
    <section id="chamados" className={styles.workspace} aria-label="Atendimento da sua conta">
     <SupportWorkspace key={`${session.user.id}:${initialId ?? ''}`} initialId={initialId} area={area} ticketLayout />
    </section>
   )}
  </main>
 );
}
