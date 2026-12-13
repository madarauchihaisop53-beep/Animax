import { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden border-b border-white/[0.06] pt-10 pb-8">
      <div className="aurora">
        <div className="aurora-blob drift-a aurora-violet" style={{ width: 420, height: 420, top: "-220px", left: "12%", opacity: 0.16 }} />
        <div className="aurora-blob drift-b aurora-pink" style={{ width: 360, height: 360, top: "-200px", left: "55%", opacity: 0.1 }} />
      </div>
      <div className="mx-auto flex w-full max-w-[1800px] flex-wrap items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div>
          <div className="flex items-center gap-3">
            <span className="section-tick" />
            <h1 className="display-title text-white" style={{ fontSize: "clamp(2.2rem, 4.5vw, 3.6rem)" }}>
              {title}
            </h1>
          </div>
          {subtitle ? <p className="mt-2.5 ml-[18px] max-w-2xl text-sm text-muted sm:text-base">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
      </div>
    </div>
  );
}
