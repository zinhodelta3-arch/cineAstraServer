import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { ArrowRight, CircleCheck, Ticket, X } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { planModalities, planModality, planMoney, planPeriod } from '@/lib/api/plan-subscription.mjs';
import { subscriptionManagementPath } from '@/lib/auth/destination.mjs';
import SubscriptionOffer from './subscription-offer';
import SubscriptionPayment from './subscription-payment';
import { FeedbackInlineAlert } from '@/components/ui/feedback';
import styles from '../ticket.module.css';
import modal from './subscription-modal.module.css';

export function SubscriptionCheckout({ subscription: s }) {
  if (!s.selectedPlanAvailable) return <p role="status">Este plano está indisponível no período escolhido.</p>;

  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">{s.selectedPlanName} · {planModality(s.modality)} · {planPeriod(s.billing)} · {planMoney(s.selectedPrice)}</p>
    {!s.offer ? <>
      {s.modality !== 'INDIVIDUAL' && <label className="grid max-w-sm gap-1 text-sm font-semibold">Pagamento do grupo
        <select className="min-h-11 rounded-lg border border-border bg-background px-3 font-normal" value={s.divisionMode} onChange={event => s.changeDivision(event.target.value)} disabled={s.pending}>
          <option value="TITULAR_PAGA">Titular paga o valor integral</option>
          <option value="DIVISAO_IGUAL">Divisão igual a partir do próximo ciclo</option>
        </select>
      </label>}
      <label className="flex items-center gap-2"><input type="checkbox" checked={s.autoRenew} onChange={event => s.changeAutoRenew(event.target.checked)} disabled={s.pending} /> Renovação automática</label>
      <Button type="button" onClick={s.review} disabled={s.pending}>{s.pending ? 'Consultando…' : 'Revisar oferta'}</Button>
    </> : <>
      <p className="text-lg font-semibold">Valor da oferta {planMoney(s.offer.offer.total)}</p>
      <Button type="button" variant="outline" onClick={s.editChoice} disabled={s.pending}>Voltar à escolha</Button>
      <SubscriptionOffer {...s} actionLabel="Aceitar e registrar assinatura" />
    </>}
  </div>;
}

function SubscriptionOptions({ subscription: s }) {
  return <div className="space-y-3">
    <fieldset disabled={s.pending}>
      <legend className="mb-1.5 font-bold">Modalidade</legend>
      <div className={modal.options}>
        {planModalities.map(({ id, name, members }) => <label key={id} className={modal.option}>
          <input type="radio" name="subscription-modality" checked={s.modality === id} onChange={() => s.changeModality(id)} />
          <span>{name}<small className="block text-muted-foreground">{members === 4 ? 'Até 4 pessoas' : members === 1 ? '1 pessoa' : '2 pessoas'}</small></span>
        </label>)}
      </div>
    </fieldset>
    <fieldset disabled={s.pending}>
      <legend className="mb-1.5 font-bold">Período</legend>
      <div className={`${modal.options} ${modal.periods}`}>
        {['monthly', 'annual'].map(period => <label key={period} className={modal.option}>
          <input type="radio" name="subscription-period" checked={s.billing === period} onChange={() => s.changeBilling(period)} />
          <span>{planPeriod(period)}</span>
        </label>)}
      </div>
    </fieldset>
    {s.modality !== 'INDIVIDUAL' && <label className="grid gap-1.5 font-bold">Pagamento do grupo
      <select className="min-h-11 w-full min-w-0 rounded-md border border-border bg-background px-2 font-normal" value={s.divisionMode} onChange={event => s.changeDivision(event.target.value)} disabled={s.pending}>
        <option value="TITULAR_PAGA">Titular paga o valor integral</option>
        <option value="DIVISAO_IGUAL">Divisão igual a partir do próximo ciclo</option>
      </select>
    </label>}
    <label className="flex items-start gap-2">
      <input className="mt-1" type="checkbox" checked={s.autoRenew} onChange={event => s.changeAutoRenew(event.target.checked)} disabled={s.pending} />
      <span>Renovação automática<small className="block text-muted-foreground">Renove a assinatura no fim de cada ciclo.</small></span>
    </label>
    {!s.selectedPlanAvailable && <p role="status">Este plano está indisponível na opção escolhida.</p>}
  </div>;
}

function SubscriptionDialog({ subscription: s }) {
  const [confirmed, setConfirmed] = useState(null);
  const [paying, setPaying] = useState(false);
  const heading = useRef(null);
  const scroller = useRef(null);
  const client = s.session.user?.role === 'CLIENTE';
  const step = confirmed ? 3 : s.result ? 2 : s.offer ? 1 : 0;
  const busy = s.pending || paying;
  const total = confirmed?.chargeAmount ?? s.offer?.offer.total ?? (s.selectedPlanAvailable ? s.selectedPrice : null);
  const paymentHref = `${subscriptionManagementPath}?cobranca=${s.result?.id}`;
  const titles = ['Configure seu plano', 'Revise sua assinatura', 'Escolha como pagar', 'Assinatura ativa'];

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  return <Dialog.Root open onOpenChange={(open, details) => {
    if (!open && (busy || details.reason === 'outside-press')) details.cancel();
    else if (!open) s.close();
  }}>
    <Dialog.Portal>
      <Dialog.Backdrop className={modal.backdrop} />
      <Dialog.Popup className={`${styles.ticket} ${modal.popup}`} initialFocus={heading}>
        <header className={modal.header}>
          <Dialog.Title className={`${styles.title} ${modal.title}`}>Contratar assinatura</Dialog.Title>
          <Dialog.Description className="mt-1 text-xs text-muted-foreground">Pagamento simulado</Dialog.Description>
          <Dialog.Close type="button" disabled={busy} className={modal.close} aria-label="Fechar assinatura"><X size={19} /></Dialog.Close>
          <ol className={modal.steps} aria-label="Etapas da contratação">
            {['Configurar', 'Revisar', 'Pagar'].map((label, index) =>
              <li key={label} aria-current={step === index ? 'step' : undefined} data-complete={step > index || undefined}>{index + 1}. {label}</li>)}
          </ol>
        </header>
        <div ref={scroller} className={modal.scroller}>
          <div className={modal.body}>
            <section className={modal.pane} aria-labelledby="subscription-step">
              {confirmed && <CircleCheck className="mb-2 text-primary" size={32} aria-hidden="true" />}
              <h3 ref={heading} id="subscription-step" tabIndex={-1} className={`${styles.title} ${modal.heading}`}>{titles[step]}</h3>
              <FeedbackInlineAlert message={s.error} />
              {step === 0 && <SubscriptionOptions subscription={s} />}
              {step === 1 && <SubscriptionOffer {...s} />}
              {step === 2 && <SubscriptionPayment id={s.result.id} onConfirmed={setConfirmed} onBusyChange={setPaying} />}
              {step === 3 && <p role="status" className="text-muted-foreground">Pagamento de {planMoney(total)} confirmado. Sua assinatura {s.selectedPlanName} está ativa.</p>}
              {step === 0 && s.session.loading && <p className="mt-3 text-muted-foreground" role="status">Consultando sua conta…</p>}
              {step === 0 && s.session.user && !client && <p className="mt-3 text-muted-foreground">Use uma conta de cliente para contratar.</p>}
            </section>
            <aside className={`${styles.stub} ${modal.summary}`} aria-label="Resumo da assinatura" aria-live="polite">
              <p className={modal.summaryLabel}><Ticket size={17} aria-hidden="true" />Resumo da assinatura</p>
              <h3 className={`${styles.title} ${modal.planName}`}>{s.selectedPlanName}</h3>
              <dl className={modal.details}>
                <div><dt>Modalidade</dt><dd>{planModality(s.modality)}</dd></div>
                <div><dt>Período</dt><dd>{planPeriod(s.billing)}</dd></div>
                <div><dt>Renovação</dt><dd>{s.autoRenew ? 'Automática' : 'Desativada'}</dd></div>
              </dl>
              <p className={modal.total}>
                <strong className={styles.title}>{planMoney(total)}</strong>
                {total != null && <small className="block text-muted-foreground">{s.billing === 'annual' ? 'Por ano' : 'Por mês'}</small>}
              </p>
            </aside>
          </div>
        </div>
        <footer className={modal.actions}>
          {step === 0 && <>
            <Dialog.Close render={<Button type="button" variant="outline" disabled={busy} />}>Voltar aos planos</Dialog.Close>
            {!s.session.loading && !s.session.user
              ? <Link className={buttonVariants()} href="/auth/login?next=%2Fcinema%2Fplanos">Entrar para assinar <ArrowRight size={16} /></Link>
              : <Button type="button" onClick={s.review} disabled={busy || !client || !s.selectedPlanAvailable}>{s.pending ? 'Consultando…' : 'Revisar assinatura'} <ArrowRight size={16} /></Button>}
          </>}
          {step === 1 && <>
            <Button type="button" variant="outline" onClick={s.editChoice} disabled={busy}>Voltar à configuração</Button>
            <Button type="button" onClick={s.subscribe} disabled={busy || !s.accepted}>{s.pending ? 'Registrando…' : 'Continuar para pagamento'} <ArrowRight size={16} /></Button>
          </>}
          {step >= 2 && <>
            {busy ? <Button type="button" variant="outline" disabled>Minhas assinaturas</Button> :
              <Link className={buttonVariants({ variant: 'outline' })} href={step === 2 ? paymentHref : subscriptionManagementPath}>Minhas assinaturas</Link>}
            <Dialog.Close render={<Button type="button" disabled={busy} />}>{step === 3 ? 'Concluir' : 'Pagar depois'}</Dialog.Close>
          </>}
        </footer>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}

export default function PlansSubscription(s) {
  return s.selected ? <SubscriptionDialog key={`${s.selected}:${s.session.user?.id ?? ''}`} subscription={s} /> : null;
}
