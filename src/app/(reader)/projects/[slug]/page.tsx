import { notFound } from 'next/navigation';
import { getProjectBySlug, getRepoReadme } from '@/lib/github';
import { getAllProjects, getPrivateProject } from '@/lib/privateProjects';
import { Markdown } from '@/lib/markdown';

export const revalidate = 3600;

export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.map(p => ({ slug: p.slug }));
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const own = getPrivateProject(slug);
  if (own) {
    const { project, body } = own;
    return (
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-50">{project.name}</h1>
        {project.description && <p className="mt-2 text-neutral-400">{project.description}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {project.homepage && (
            <a className="text-blue-400 hover:underline" href={project.homepage} target="_blank" rel="noopener noreferrer">Visit the site</a>
          )}
          <span className="text-neutral-500">The code is private; this is an overview.</span>
        </p>
        <div className="mt-8">
          <Markdown>{body}</Markdown>
          {project.status && <p className="mt-6 text-sm text-neutral-400"><strong className="text-neutral-300">Status:</strong> {project.status}</p>}
        </div>
      </article>
    );
  }

  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const readme = await getRepoReadme(project.name);

  return (
    <article className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight text-neutral-50">{project.name}</h1>
      {project.description && <p className="mt-2 text-neutral-400">{project.description}</p>}
      <p className="mt-2 text-sm">
        <a className="text-blue-400 hover:underline" href={project.url} target="_blank" rel="noopener noreferrer">View on GitHub</a>
      </p>
      <div className="mt-8">
        {readme ? <Markdown>{readme}</Markdown> : <p className="text-neutral-500">No README yet.</p>}
      </div>
    </article>
  );
}
