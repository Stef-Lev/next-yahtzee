"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./Dialog.module.css";

type Props = {
  open: boolean;
  title: string;
  description?: string;
  children?: ReactNode;
  actions: ReactNode;
  onClose: () => void;
};

export default function Dialog({ open, title, description, children, actions, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
    >
      <button className={styles.close} type="button" aria-label="Close dialog" onClick={onClose}>
        <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
      </button>
      <h2 id={titleId} className={styles.title}>{title}</h2>
      {description && <p id={descriptionId} className={styles.description}>{description}</p>}
      {children}
      <div className={styles.actions}>{actions}</div>
    </dialog>
  );
}
