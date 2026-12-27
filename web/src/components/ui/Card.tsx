import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-card shadow-card",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  numero,
  titulo,
  descricao,
  acao,
  className,
}: {
  numero?: string;
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        {numero ? (
          <span className="mt-0.5 inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-ink px-1.5 font-display text-base font-bold leading-none text-brand">
            {numero}
          </span>
        ) : null}
        <div>
          <h2 className="font-display text-2xl font-bold uppercase leading-none tracking-wide text-ink">
            {titulo}
          </h2>
          {descricao ? (
            <p className="mt-1.5 text-sm text-muted">{descricao}</p>
          ) : null}
        </div>
      </div>
      {acao}
    </div>
  );
}
