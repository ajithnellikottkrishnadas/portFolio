
import { projects } from '../config/profile';
import SectionHeading from './SectionHeading';
import ProjectCard from './projects/ProjectCard';
import Reveal from './Reveal';

export default function Projects() {
  return (
    <section
      id="projects"
      aria-labelledby="projects-title"
      className="w-full max-w-full overflow-x-clip py-[var(--m-section-y)] lg:py-32"
    >
      <div className="mx-auto w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="04 — Featured Projects"
            title="Selected Work"
            id="projects-title"
          >
            <p>
              A collection of personal projects, full-stack applications
              and cloud infrastructure implementations.
            </p>
          </SectionHeading>
        </Reveal>

        <Reveal
          stagger
          className="mt-10 grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:mt-14 lg:gap-7"
        >
          {projects.map((project) => (
            <div key={project.id} className="w-full min-w-0 max-w-full">
              <ProjectCard project={project} />
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
