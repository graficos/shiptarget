export interface DocLike {
  path: string;
  title: string;
  description: string;
  section: string;
  order: number;
}

export interface DocGroup<T extends DocLike> {
  title: string;
  items: T[];
}

export function sortDocs<T extends DocLike>(docs: T[]): T[] {
  return [...docs].sort(
    (left, right) => left.order - right.order || left.title.localeCompare(right.title),
  );
}

export function groupDocs<T extends DocLike>(docs: T[]): DocGroup<T>[] {
  const groups: DocGroup<T>[] = [];
  for (const doc of sortDocs(docs)) {
    let group = groups.find((entry) => entry.title === doc.section);
    if (!group) {
      group = { title: doc.section, items: [] };
      groups.push(group);
    }
    group.items.push(doc);
  }
  return groups;
}
