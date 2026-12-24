// The files in the explorer. Every file is a real page with its own address.
import { getCollection } from 'astro:content';

export type File = { id: string; href: string; name: string; dir?: string; icon: string; lang: string; what: string };

export const getProjects = async () =>
  (await getCollection('projects', ({ data }) => !data.draft)).sort((a, b) => a.data.order - b.data.order);

export async function getFiles(): Promise<File[]> {
  const projects = await getProjects();
  return [
    { id: 'readme', href: '/', name: 'README.md', icon: 'md', lang: 'Markdown', what: 'Start here' },
    ...projects.map((p) => ({ id: p.id, href: `/projects/${p.id}/`, name: `${p.id}.md`, dir: 'projects', icon: 'md', lang: 'Markdown', what: `${p.data.title}, project` })),
    { id: 'experience', href: '/experience/', name: 'experience.log', icon: 'log', lang: 'Git log', what: 'Where I have worked' },
    { id: 'skills', href: '/skills/', name: 'pubspec.yaml', icon: 'yaml', lang: 'YAML', what: 'Skills' },
    { id: 'contact', href: '/contact/', name: 'contact.json', icon: 'json', lang: 'JSON', what: 'Contact' },
    { id: 'resume', href: '/resume/', name: 'resume.pdf', icon: 'pdf', lang: 'PDF', what: 'Resume' },
  ];
}
