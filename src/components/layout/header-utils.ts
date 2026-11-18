export function resolveHref(href: string): string {
  return href.startsWith("#") ? `/${href}` : href;
}

export function isActiveHref(pathname: string, href: string): boolean {
  const resolved = resolveHref(href);

  if (resolved === "/" || resolved === "/#top") {
    return pathname === "/";
  }

  return !resolved.includes("#") && pathname === resolved;
}
