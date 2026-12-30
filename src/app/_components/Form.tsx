"use client";
import type { ReactNode } from "react";

export type Field = (name: string) => string;
type Props = {
  children: ReactNode;
  submit: (field: Field) => void;
  label: string;
  disabled: boolean;
  close?: () => void;
  error?: string;
  danger?: boolean;
};

export function Form(props: Props) {
  const { children, submit, label, disabled, close, error, danger } = props;
  return (
    <form
      className="fields"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled) return;
        const data = new FormData(event.currentTarget);
        submit((name) => {
          const value = data.get(name);
          return typeof value === "string" ? value.trim() : "";
        });
      }}
    >
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        {close && (
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
        )}
        <button
          className={danger ? "primary danger" : "primary"}
          disabled={disabled}
        >
          {label}
        </button>
      </div>
    </form>
  );
}
