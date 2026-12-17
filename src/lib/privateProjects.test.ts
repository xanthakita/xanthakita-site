import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

vi.mock('@/lib/github', () => ({
  getShowcaseRepos: vi.fn(async () => [
    { name: 'toque', slug: 'toque', description: null, url: 'https://github.com/x/toque', homepage: null, updatedAt: '2024-01-01', topics: ['showcase'] },
  ]),
}));

import { getPrivateProjects, getPrivateProject, getAllProjects } from '@/lib/privateProjects';
import { getShowcaseRepos } from '@/lib/github';

let dir: string;
beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'projects-'));
  fs.writeFileSync(path.join(dir, 'second.md'), '---\nname: Second\nsite: https://two.example\nsummary: Two.\nstatus: Live.\norder: 2\n---\n\nAbout two.\n');
  fs.writeFileSync(path.join(dir, 'first.md'), '---\nname: First\nsite: https://one.example\norder: 1\n---\n\nAbout one.\n');
});
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('private project overviews', () => {
  it('reads the overviews in their set order, marked private, linking to the live site', () => {
    const ps = getPrivateProjects(dir);
    expect(ps.map(p => p.slug)).toEqual(['first', 'second']);
    expect(ps[1]).toMatchObject({ name: 'Second', homepage: 'https://two.example', description: 'Two.', status: 'Live.', private: true });
  });

  it('returns one overview body by slug, and null for an unknown slug', () => {
    expect(getPrivateProject('second', dir)?.body).toBe('About two.');
    expect(getPrivateProject('nope', dir)).toBeNull();
  });

  it('lists the overviews before the public showcase repos', async () => {
    expect((await getAllProjects(dir)).map(p => p.slug)).toEqual(['first', 'second', 'toque']);
  });

  it('still lists the overviews when GitHub is down', async () => {
    vi.mocked(getShowcaseRepos).mockRejectedValueOnce(new Error('503'));
    expect((await getAllProjects(dir)).map(p => p.slug)).toEqual(['first', 'second']);
  });
});

describe('the real overviews', () => {
  it('has the six approved projects with a site and status each, and no em dashes', () => {
    const ps = getPrivateProjects();
    expect(ps.map(p => p.name)).toEqual(['K9 Kennel Help', 'Local Gems', 'Litter Lab', 'Wagner Forge', 'Moonlight Shibas', 'intheupstate.net']);
    for (const p of ps) {
      expect(p.homepage).toMatch(/^https:\/\//);
      expect(p.status).toBeTruthy();
      expect(getPrivateProject(p.slug)!.body).not.toMatch(/—/);
    }
  });
});
