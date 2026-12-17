import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import type { Project } from '@/lib/types';
import { getShowcaseRepos } from '@/lib/github';

// Projects whose code is private. Each is a hand-written overview in content/projects/<slug>.md
// (what it is, who it is for, status), so nothing proprietary comes from the repository itself.
const DIR = path.join(process.cwd(), 'content', 'projects');

const str = (v: unknown) => (typeof v === 'string' ? v : '');

function read(dir: string, file: string): { project: Project; body: string; order: number } {
  const slug = file.replace(/\.md$/, '');
  const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'));
  const site = str(data.site);
  return {
    project: {
      name: str(data.name) || slug,
      slug,
      description: str(data.summary) || null,
      url: site,
      homepage: site || null,
      updatedAt: '',
      topics: [],
      private: true,
      status: str(data.status) || undefined,
    },
    body: content.trim(),
    order: typeof data.order === 'number' ? data.order : 999,
  };
}

function all(dir: string) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => read(dir, f)).sort((a, b) => a.order - b.order);
}

export function getPrivateProjects(dir: string = DIR): Project[] {
  return all(dir).map(x => x.project);
}

export function getPrivateProject(slug: string, dir: string = DIR): { project: Project; body: string } | null {
  const hit = all(dir).find(x => x.project.slug === slug);
  return hit ? { project: hit.project, body: hit.body } : null;
}

/** The rail's Projects list: the private overviews first (in their set order), then public showcase repos. */
export async function getAllProjects(dir: string = DIR): Promise<Project[]> {
  let repos: Project[] = [];
  try {
    repos = await getShowcaseRepos();
  } catch {
    repos = [];
  }
  const own = getPrivateProjects(dir);
  const taken = new Set(own.map(p => p.slug));
  return [...own, ...repos.filter(r => !taken.has(r.slug))];
}
