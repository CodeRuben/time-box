export interface BookAuthorIdentity {
  key: string;
  name: string;
}

export function normalizeBookAuthor(author: string): BookAuthorIdentity {
  const name = author.trim().replace(/\s+/g, " ");

  return {
    key: name.toLowerCase(),
    name,
  };
}
