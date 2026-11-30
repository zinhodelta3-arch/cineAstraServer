"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { Toast } from "@base-ui/react/toast";
import { Check, CircleAlert, Info, TriangleAlert, X } from "lucide-react";
import styles from "./feedback.module.css";

const AlertContext = createContext(null);
const toastManager = Toast.createToastManager();
const alertIcons = { error: CircleAlert, warning: TriangleAlert, info: Info };

function ToastViewport() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport className={styles.toastViewport} aria-label="Confirmações">
        {toasts.map(toast => (
          <Toast.Root key={toast.id} toast={toast} className={styles.toast}>
            <span className={styles.toastStub} aria-hidden="true"><Check size={19} /></span>
            <Toast.Content className={styles.toastContent}><Toast.Title className={styles.toastTitle} /></Toast.Content>
            <Toast.Close className={styles.close} aria-label="Fechar confirmação"><X size={16} /></Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

function AlertCard({ alert, onClose }) {
  const { message, title, label, tone, actionLabel, act } = alert;
  const Icon = alertIcons[tone] ?? CircleAlert;
  const card = useRef(null);
  const previousFocus = useRef(null);

  const dismiss = () => {
    if (card.current?.contains(document.activeElement) && previousFocus.current?.isConnected) {
      previousFocus.current.focus({ preventScroll: true });
    }
    onClose();
  };

  return (
    <section
      ref={card}
      className={styles.alert}
      data-tone={tone}
      data-action={Boolean(actionLabel)}
      aria-label={label}
      onFocus={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) previousFocus.current = event.relatedTarget;
      }}
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.stopPropagation();
          dismiss();
        }
      }}
    >
      <div className={styles.alertHeader}>
        <Icon size={17} aria-hidden="true" />
        <span>{label}</span>
        <button className={styles.close} type="button" onClick={dismiss} aria-label="Fechar alerta"><X size={16} /></button>
      </div>
      <div className={styles.alertMessage}>
        <strong>{title || message}</strong>
        {title && <p>{message}</p>}
      </div>
      {actionLabel && <div className={styles.alertStub}><button type="button" onClick={act}>{actionLabel}</button></div>}
    </section>
  );
}

export function FeedbackProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const remove = useCallback(id => setAlerts(current => current.filter(alert => alert.id !== id)), []);
  const register = useCallback(alert => {
    setAlerts(current => [...current.filter(item => item.id !== alert.id), alert]);
    return () => remove(alert.id);
  }, [remove]);
  const current = alerts.at(-1);

  return (
    <AlertContext.Provider value={register}>
      <Toast.Provider toastManager={toastManager} timeout={6500} limit={2}>
        {children}
        <ToastViewport />
        <p className="sr-only" role="alert" aria-atomic="true">{current && [current.title, current.message].filter(Boolean).join(". ")}</p>
        {current && <AlertCard key={current.id} alert={current} onClose={() => remove(current.id)} />}
      </Toast.Provider>
    </AlertContext.Provider>
  );
}

export function showFeedbackToast(message) {
  if (typeof message === "string" && message.trim()) {
    toastManager.add({ id: message, title: message });
  }
}

export function FeedbackToast({ message }) {
  const announced = useRef(null);
  useEffect(() => {
    if (message !== announced.current) {
      announced.current = message;
      showFeedbackToast(message);
    }
  }, [message]);
  return null;
}

export function FeedbackAlert({ message, title, label = "Atenção", tone = "error", actionLabel, onAction }) {
  const id = useId();
  const register = useContext(AlertContext);
  const latestAction = useRef(onAction);

  useEffect(() => {
    latestAction.current = onAction;
  }, [onAction]);

  useEffect(() => {
    if (typeof message !== "string" || !message.trim()) return;
    return register?.({ id, message, title, label, tone, actionLabel, act: () => latestAction.current?.() });
  }, [id, register, message, title, label, tone, actionLabel]);

  return null;
}

export function FeedbackInlineAlert({ message, className = "" }) {
  if (!message) return null;
  return (
    <p className={`${className} ${styles.inlineAlert}`} role="alert">
      <CircleAlert size={17} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
