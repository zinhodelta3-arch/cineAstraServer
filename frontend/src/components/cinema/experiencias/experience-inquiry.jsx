'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Dialog } from '@base-ui/react/dialog';
import { ArrowRight, CheckCircle2, Ticket, X } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { FeedbackInlineAlert } from '@/components/ui/feedback';
import { useSession } from '@/hooks/auth/use-session';
import { usePublicList } from '@/hooks/cinema/home/use-public-list';
import { useExperienceDetails } from '@/hooks/cinema/experiencias/use-cinema-experiences';
import { experienceRequestHref, validateExperienceInquiry } from '@/lib/api/experience-inquiry.mjs';
import { readSessionResponse, sessionFetch } from '@/lib/auth/session-response.mjs';
import { cinemaLocation, eventSeatingLabels, venueTypes } from '@/lib/api/cinema-locations.mjs';
import ExperienceImage from './experience-image';
import styles from '../ticket.module.css';
import modal from '../ticket-dialog.module.css';

const catalogPath = '/cinema/experiencias';
const customValue = 'personalizado';
const field = 'min-h-11 w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const label = 'grid min-w-0 content-start gap-1.5 text-sm font-semibold';
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });
const stepTitles = ['Como será o evento?', 'Conte mais sobre o evento', 'Revise sua solicitação'];
const stepLabels = ['Evento', 'Detalhes', 'Revisar'];
const actionLabels = ['Continuar', 'Revisar solicitação', 'Enviar solicitação'];

export default function ExperienceInquiry({ initialFormat, initialExperience, finalFocus, onClose, catalog }) {
  const [format, setFormat] = useState(initialFormat);
  const [location, setLocation] = useState(null);
  const [draft, setDraft] = useState({ customSpace: '', date: '', time: '', guests: '', details: '', requirements: '', preferences: '' });
  const [step, setStep] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null);
  const active = useRef(null);
  const heading = useRef(null);
  const scroller = useRef(null);
  const formId = useId();
  const session = useSession();
  const client = session.user?.role === 'CLIENTE';
  const fetchedCatalog = usePublicList(catalog ? null : '/experiences?limit=12');
  const formats = catalog ?? fetchedCatalog;
  const custom = format === customValue;
  const preset = initialExperience?.id === format ? initialExperience : null;
  const detail = useExperienceDetails(custom || preset ? '' : format);
  const selected = preset ?? detail.item;
  const linkedLocation = selected?.location;
  const limit = (linkedLocation ?? location)?.eventCapacity ?? 100000;
  const minimumDate = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const returnPath = catalogPath + '/solicitar' + (format ? '?experiencia=' + format : '');

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step, sent]);

  function readDraft(event) {
    const { name, value } = event.currentTarget;
    setDraft(previous => ({ ...previous, [name]: value }));
    setError('');
  }

  function back() {
    setError('');
    setStep(current => current - 1);
  }

  async function submit(event) {
    event.preventDefault();
    if (active.current || sent || !client || (!custom && !selected)) return;
    if (step === 0) {
      if (custom && draft.customSpace.trim().length < 3) {
        setError('Informe o espaço desejado em pelo menos 3 caracteres.');
        return;
      }
      setStep(1);
      return;
    }

    const { customSpace, ...fields } = draft;
    const input = validateExperienceInquiry({
      ...fields,
      ...(custom ? { customSpace } : { experienceId: format }),
      locationId: selected?.locationId ?? location?.id,
      guests: Number(draft.guests),
    }, minimumDate);
    if (!input || input.guests > limit) {
      setError(step === 1 ? 'Descreva o evento em pelo menos 10 caracteres e confira os dados do evento.' : 'Volte e confira a data e a quantidade de participantes.');
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }

    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    setError('');
    try {
      const response = await sessionFetch('/api/experiences/inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input), signal: controller.signal,
      });
      const request = await readSessionResponse(response);
      if (!controller.signal.aborted) setSent(request);
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause.message);
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  const extraOption = format && !custom && !formats.items.some(item => item.id === format);
  const summaryFormat = custom ? draft.customSpace.trim() || 'Espaço personalizado' : selected?.title ?? 'A definir';
  const eventDate = new Date(draft.date + 'T00:00:00Z');
  const summaryDate = Number.isFinite(eventDate.getTime())
    ? dateFormat.format(eventDate) + (draft.time ? ' às ' + draft.time : '') : 'A definir';
  const guests = Number(draft.guests);
  const summaryGuests = guests > 0 ? guests.toLocaleString('pt-BR') + (guests === 1 ? ' pessoa' : ' pessoas') : 'A definir';
  const summaryLocation = (linkedLocation ?? location)?.name ?? 'Sem unidade definida';
  const summary = [['Data', summaryDate], ['Público', summaryGuests], ['Unidade', summaryLocation]];

  return <Dialog.Root open onOpenChange={(open, details) => {
    if (!open && (active.current || details.reason === 'outside-press')) details.cancel();
    else if (!open) onClose();
  }}>
    <Dialog.Portal>
      <Dialog.Backdrop className={modal.backdrop} />
      <Dialog.Popup className={[styles.ticket, modal.popup].join(' ')} initialFocus={heading}
        finalFocus={finalFocus ? () => finalFocus : undefined}
        style={{ '--ticket-dialog-width': '924px', '--ticket-dialog-stub': '270px' }}>
        <header className={modal.header}>
          <Dialog.Title className={[styles.title, modal.title].join(' ')}>Solicitar orçamento</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">A equipe confirma disponibilidade e valores após a análise.</Dialog.Description>
          <Dialog.Close type="button" disabled={pending} className={modal.close} aria-label="Fechar orçamento"><X size={19} /></Dialog.Close>
          <ol className={modal.steps} aria-label="Etapas do orçamento">
            {stepLabels.map((name, index) => <li key={name} aria-current={!sent && step === index ? 'step' : undefined}
              data-complete={sent || step > index ? '' : undefined}>{index + 1}. {name}</li>)}
          </ol>
        </header>

        <div className={modal.scroller} ref={scroller}>
          <div className={modal.body}>
            <form id={formId} className={modal.pane} onSubmit={submit}>
              {sent && <CheckCircle2 size={32} className="mb-2 text-primary" aria-hidden="true" />}
              <h3 ref={heading} tabIndex={-1} className={[styles.title, modal.heading].join(' ')}>{sent ? 'Solicitação enviada' : stepTitles[step]}</h3>
              <FeedbackInlineAlert message={error} />
              {sent ? <>
                <div className="my-4 rounded-md border border-dashed border-border bg-background px-4 py-3" role="status">
                  <p className="text-muted-foreground">Protocolo</p>
                  <p className="text-lg font-extrabold text-primary">{sent.protocol}</p>
                </div>
                <p className="text-muted-foreground">Acompanhe a resposta na área de Experiências.</p>
              </> : step === 0 ? <div className="grid min-w-0 gap-4">
                <label className={label}>Formato do evento
                  <select required className={field} value={format} onChange={event => { setFormat(event.target.value); setError(''); }}>
                    <option value="">Selecione um formato</option>
                    <option value={customValue}>Espaço personalizado</option>
                    {extraOption && <option value={format}>{selected?.title ?? 'Experiência selecionada'}</option>}
                    {formats.items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
                  </select>
                </label>
                {formats.loading && <p role="status" className="text-muted-foreground">Carregando formatos…</p>}
                {formats.error && <div role="alert"><p>{formats.error}</p>
                  <Button type="button" variant="outline" onClick={formats.items.length ? formats.loadMore : formats.retry}>Tentar novamente</Button>
                </div>}
                {formats.cursor && !formats.error && <Button type="button" variant="outline" disabled={formats.loading} onClick={formats.loadMore} className="w-fit">Mais formatos do catálogo</Button>}
                {detail.loading && <p role="status">Consultando experiência…</p>}
                {detail.error && <div role="alert"><p>{detail.error}</p><Button type="button" variant="outline" onClick={detail.retry}>Tentar novamente</Button></div>}
                {custom && <label className={label}>Que espaço você precisa?
                  <input name="customSpace" value={draft.customSpace} onChange={readDraft} required minLength={3} maxLength={150}
                    placeholder="Ex.: Cinema ao ar livre" className={field} />
                </label>}
                <div className="grid min-w-0 grid-cols-2 gap-2 min-[691px]:grid-cols-3">
                  <label className={label}>Data desejada<input name="date" type="date" required min={minimumDate} value={draft.date} onChange={readDraft} className={field} /></label>
                  <label className={label}><span>Horário <span className="font-normal text-muted-foreground">(opcional)</span></span>
                    <input name="time" type="time" value={draft.time} onChange={readDraft} className={field} />
                  </label>
                  <label className={label + ' col-span-2 min-[691px]:col-span-1'}>{custom || linkedLocation || location ? 'Participantes' : 'Pessoas ou veículos'}
                    <input name="guests" type="number" required min="1" max={limit} value={draft.guests} onChange={readDraft} className={field} />
                  </label>
                </div>
                {linkedLocation ? <div className="border-t border-dashed border-border pt-3">
                  <p className="font-semibold">Unidade da experiência</p>
                  <LocationSummary location={{ ...linkedLocation, type: venueTypes[linkedLocation.type],
                    eventSeating: eventSeatingLabels[linkedLocation.eventSeating] }} />
                </div> : <LocationChoice location={location} onChange={value => { setLocation(value); setError(''); }} />}
                {!session.loading && !client && <p className="text-muted-foreground">{session.user ? 'Use uma conta de cliente para solicitar.' : 'Entre na sua conta para continuar a solicitação.'}</p>}
              </div> : step === 1 ? <div className="grid gap-4">
                <label className={label}>Descrição do evento
                  <textarea name="details" value={draft.details} onChange={readDraft} required minLength={10} maxLength={4000} rows={4}
                    placeholder="Conte o objetivo, a duração e se já tem um local em mente." className={field + ' resize-y'} />
                </label>
                <label className={label}><span>Requisitos de estrutura <span className="font-normal text-muted-foreground">(opcional)</span></span>
                  <textarea name="requirements" value={draft.requirements} onChange={readDraft} maxLength={1000} rows={2}
                    placeholder="Ex.: Projeção, som ou acessibilidade" className={field + ' resize-y'} />
                </label>
                <label className={label}><span>Preferências <span className="font-normal text-muted-foreground">(opcional)</span></span>
                  <textarea name="preferences" value={draft.preferences} onChange={readDraft} maxLength={1000} rows={2} className={field + ' resize-y'} />
                </label>
              </div> : <div className="divide-y divide-dashed divide-border">
                {[
                  ['Evento', [summaryFormat, summaryDate, summaryGuests, summaryLocation].join(' · ')],
                  ['Descrição do evento', draft.details],
                  ['Requisitos de estrutura', draft.requirements],
                  ['Preferências', draft.preferences],
                ].filter(([, value]) => value.trim()).map(([name, value]) =>
                  <div key={name} className="py-3">
                    <p className="font-bold">{name}</p>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{value}</p>
                  </div>)}
              </div>}
            </form>

            <aside aria-label="Resumo do evento" className={[styles.stub, modal.summary].join(' ')}>
              <p className={modal.summaryLabel}><Ticket size={17} aria-hidden="true" />Resumo do evento</p>
              {selected?.imageUrl && <ExperienceImage key={selected.imageUrl} src={selected.imageUrl} alt=""
                className="hidden h-[122px] w-full rounded-md border border-border min-[691px]:block" />}
              <h3 className={[styles.title, modal.planName, 'col-span-full'].join(' ')}>{summaryFormat}</h3>
              <dl className="col-span-full flex flex-wrap gap-x-3 text-xs min-[691px]:block">
                {summary.map(([name, value]) => <div key={name} className="flex gap-2 py-1 min-[691px]:grid min-[691px]:grid-cols-[4rem_minmax(0,1fr)] min-[691px]:border-b min-[691px]:border-dashed min-[691px]:border-border">
                  <dt className="text-muted-foreground">{name}</dt><dd className="min-w-0 wrap-anywhere">{value}</dd>
                </div>)}
              </dl>
            </aside>
          </div>
        </div>

        <footer className={modal.actions}>
          {sent ? <>
            <Dialog.Close render={<Button type="button" variant="outline" />}>Concluir</Dialog.Close>
            <Link className={buttonVariants()} href={experienceRequestHref(sent.id)}>Acompanhar solicitação <ArrowRight size={16} /></Link>
          </> : <>
            {step === 0
              ? <Dialog.Close render={<Button type="button" variant="outline" />}>Voltar às experiências</Dialog.Close>
              : <Button type="button" variant="outline" disabled={pending} onClick={back}>{step === 1 ? 'Voltar ao evento' : 'Voltar aos detalhes'}</Button>}
            {!session.loading && !session.user
              ? <Link className={buttonVariants()} href={'/auth/login?next=' + encodeURIComponent(returnPath)}>Entrar para solicitar <ArrowRight size={16} /></Link>
              : <Button type="submit" form={formId} disabled={pending || !client || Boolean(format && !custom && !selected)}>
                {pending ? 'Enviando…' : actionLabels[step]} <ArrowRight size={16} />
              </Button>}
          </>}
        </footer>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}

function LocationSummary({ location }) {
  const resources = [location.type, location.eventCapacity && `Até ${location.eventCapacity.toLocaleString('pt-BR')} pessoas`, location.eventSeating].filter(Boolean);
  return <p className="mt-1 text-sm text-muted-foreground">{[location.name, ...resources].join(' · ')}</p>;
}

function LocationChoice({ location, onChange }) {
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const locations = usePublicList(`/locations?limit=20${query ? `&q=${encodeURIComponent(query)}` : ''}`);
  return <div className="grid gap-2">
    <label className={label}><span>Unidade preferida <span className="font-normal text-muted-foreground">(opcional)</span></span>
      <select className={field} value={location?.id ?? ''} onChange={event => {
        const item = locations.items.find(row => String(row.id_local) === event.target.value);
        onChange(item ? cinemaLocation(item) : event.target.value ? location : null);
      }}>
        <option value="">Sem unidade definida</option>
        {location && !locations.items.some(row => String(row.id_local) === location.id) && <option value={location.id}>{location.name}</option>}
        {locations.items.map(row => <option key={row.id_local} value={row.id_local}>{row.nome} · {row.cidade}, {row.estado}</option>)}
      </select>
    </label>
    <details className="text-sm">
      <summary className="w-fit cursor-pointer font-semibold text-primary">Buscar unidade</summary>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        <label className={`${label} grow`}>Buscar unidade
          <input type="search" className={field} placeholder="Nome ou cidade" maxLength={150} value={search} onChange={event => setSearch(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); setQuery(search.trim()); } }} />
        </label>
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setQuery(search.trim())}>Buscar</Button>
      </div>
    </details>
      {locations.loading && <p className="text-sm" role="status">Consultando unidades…</p>}
      {locations.error && <div role="alert"><p>{locations.error}</p><Button type="button" variant="outline" onClick={locations.items.length ? locations.loadMore : locations.retry}>Tentar novamente</Button></div>}
      {!locations.loading && !locations.error && !locations.items.length && <p className="text-sm">Nenhuma unidade encontrada.</p>}
      {locations.cursor && !locations.error && <Button type="button" variant="outline" disabled={locations.loading} className="w-fit" onClick={locations.loadMore}>Mais unidades</Button>}
    {location ? <LocationSummary location={location} /> : <p className="text-sm text-muted-foreground">Sem unidade definida, a equipe fará a triagem do pedido.</p>}
  </div>;
}
