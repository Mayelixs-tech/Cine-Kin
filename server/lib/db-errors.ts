function matchesSqliteDuplicate(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const candidate = value as {
    code?: string;
    errno?: number;
    message?: string;
  };
  if (
    candidate.code === "SQLITE_CONSTRAINT_UNIQUE" ||
    candidate.code === "SQLITE_CONSTRAINT_PRIMARYKEY" ||
    candidate.code === "SQLITE_CONSTRAINT" ||
    candidate.code === "ER_DUP_ENTRY" ||
    candidate.errno === 1062
  ) {
    return true;
  }
  if (
    typeof candidate.message === "string" &&
    /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE/i.test(candidate.message)
  ) {
    return true;
  }
  return false;
}

export function isDuplicateKeyError(error: unknown): boolean {
  if (matchesSqliteDuplicate(error)) return true;
  const wrapped = (error as { cause?: unknown })?.cause;
  return matchesSqliteDuplicate(wrapped);
}
