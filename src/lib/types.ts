export interface Project {
  name: string;
  slug: string;
  description: string | null;
  url: string;
  homepage: string | null;
  updatedAt: string; // ISO8601
  topics: string[];
  /** A project whose code is private: shown from a written overview in content/projects, not from GitHub. */
  private?: boolean;
  status?: string;
}
