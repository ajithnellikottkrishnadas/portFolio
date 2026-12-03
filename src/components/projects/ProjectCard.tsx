
import { useState, type ReactNode } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { GithubIcon } from '../icons';
import type { ProjectItem } from '../../config/profile';

function ProjectLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: ReactNode;
}) {
  if (!href) {
    return (
      <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-dashed border-white/15 px-3 py-2 text-xs text-[var(--text-muted)]">
        {icon}
        {label}: link not added yet
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-[var(--text)] hover:border-sky-400/50 hover:bg-sky-400/10"
    >
      {icon}
      {label}
      <ArrowUpRight className="h-3.5 w-3.5 flex-none" />
    </a>
  );
}

function initialsOf(title: string) {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export default function ProjectCard({
  project,
}: {
  project: ProjectItem;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = `project-${project.id}-details`;

  return (
    <article className="glass flex h-full w-full min-w-0 max-w-full flex-col overflow-hidden rounded-xl lg:rounded-2xl">

      {/* Desktop preview - completely static */}
      <div
        className="relative hidden aspect-[16/9] overflow-hidden border-b border-white/10 bg-[#070c1d] lg:block"
        style={{
          background: `radial-gradient(circle at 30% 20%, ${project.accent}33, transparent 55%), radial-gradient(circle at 80% 90%, #7c3aed33, transparent 50%), #070c1d`,
        }}
      >
        <div className="absolute inset-0 grid place-items-center">
          <div className="flex flex-col items-center gap-2 text-[var(--text-muted)]">
            <span className="font-mono text-3xl font-bold">
              {initialsOf(project.title)}
            </span>
            <span className="font-mono text-[11px] uppercase tracking-widest">
              {project.kind}
            </span>
          </div>
        </div>
      </div>

      {/* Compact mobile card */}
      <div className="flex min-h-16 w-full min-w-0 items-center gap-2 p-3.5 lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span
            className="grid h-10 w-10 flex-none place-items-center rounded-lg font-mono text-xs font-bold text-[var(--text)]"
            style={{
              background: `linear-gradient(135deg, ${project.accent}55, #7c3aed44)`,
            }}
          >
            {initialsOf(project.title)}
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate font-mono text-[10px] uppercase tracking-wider text-sky-200">
              {project.kind}
            </span>
            <span className="block truncate text-sm font-semibold text-[var(--text)]">
              {project.title}
            </span>
          </span>

          <ChevronDown
            className={`h-4 w-4 flex-none text-[var(--text-muted)] ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {project.github && (
          <a
            href={project.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${project.title} GitHub repository`}
            className="grid h-9 w-9 flex-none place-items-center rounded-full border border-white/15 text-[var(--text-muted)]"
          >
            <GithubIcon className="h-4 w-4" />
          </a>
        )}
      </div>

      {/* Project information */}
      <div
        id={detailsId}
        className={`min-w-0 flex-1 flex-col px-3.5 pb-3.5 lg:flex lg:p-7 ${
          open ? 'flex' : 'hidden'
        }`}
      >
        <h3 className="hidden break-words text-xl font-semibold text-[var(--text)] lg:block">
          {project.title}
        </h3>

        <p className="mt-2 break-words text-sm leading-relaxed text-[var(--text-muted)] lg:mt-3">
          {project.summary}
        </p>

        {project.tech.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5 lg:mt-5 lg:gap-2">
            {project.tech.map((technology) => (
              <li
                key={technology}
                className="max-w-full break-words rounded-md border border-sky-400/20 bg-sky-400/[0.06] px-2 py-1 font-mono text-[10px] text-sky-100 lg:text-[11px]"
              >
                {technology}
              </li>
            ))}
          </ul>
        )}

        {/* Project features */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${detailsId}-features`}
          onClick={() => setOpen((value) => !value)}
          className="mt-5 hidden min-h-11 items-center gap-2 self-start text-sm text-sky-300 lg:inline-flex"
        >
          {open ? 'Hide details' : 'Show details'}
          <ChevronDown
            className={`h-4 w-4 ${open ? 'rotate-180' : ''}`}
          />
        </button>

        <div
          id={`${detailsId}-features`}
          className="mt-4"
        >
          <ul className="space-y-2 text-sm text-[var(--text-muted)]">
            {project.features.map((feature) => (
              <li key={feature} className="flex min-w-0 gap-3">
                <span className="mt-2 h-1 w-1 flex-none rounded-full bg-violet-400" />
                <span className="min-w-0 break-words">{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-5 lg:pt-6">
          <ProjectLink
            href={project.github}
            label="GitHub"
            icon={<GithubIcon className="h-3.5 w-3.5" />}
          />

          <ProjectLink
            href={project.liveDemo}
            label="Live demo"
            icon={<ArrowUpRight className="h-3.5 w-3.5" />}
          />
        </div>
      </div>
    </article>
  );
}
