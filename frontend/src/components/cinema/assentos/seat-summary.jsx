import { ArrowRight } from "lucide-react";
import ResumoCompra from "@/components/cinema/card/resumocompra";
import { FeedbackAlert } from "@/components/ui/feedback";

export default function SeatSummary({ session, selection }) {
  return <ResumoCompra
    session={session}
    seats={selection.selected}
    onRemoveSeat={selection.selectSeat}
    seatsDisabled={selection.continuing}
    totalLabel="PRÓXIMA ETAPA"
    totalNote="Escolha os tipos de ingresso e confira os valores na próxima etapa."
    action={<button type="button" disabled={!selection.selected.length || selection.continuing || selection.checkingSession} onClick={selection.continueToTickets}>{selection.continuing ? "Abrindo ingressos…" : "Revisar ingressos"}<ArrowRight size={18} aria-hidden="true" /></button>}
    footerContent={<FeedbackAlert label="Assentos" tone="warning" message={selection.error} actionLabel="Voltar ao mapa" onAction={() => document.getElementById("mapa-de-assentos")?.focus()} />}
  />;
}
