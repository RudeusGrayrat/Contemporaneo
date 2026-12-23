export function returnPath(path?: string | null) {
  if (!path || !path.startsWith("/") || path.startsWith("//") || /[\\\u0000-\u001f]/.test(path))
    return "/mi-cuenta";
  try {
    const u = new URL(path, "https://cont.local");
    if (u.origin !== "https://cont.local" || u.pathname.startsWith("//") || u.pathname.startsWith("/api/"))
      return "/mi-cuenta";
    return u.pathname + u.search + u.hash;
  } catch {
    return "/mi-cuenta";
  }
}
