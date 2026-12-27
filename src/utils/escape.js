export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function unescapeHtml(str) {
  return String(str)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

const YAML_SPECIAL = /[:#\-?\[\]{},&*!|>'"%]/;

export function escapeYaml(str) {
  const s = String(str);
  if (s.includes('\n') || s.includes('\r')) {
    return JSON.stringify(s);
  }
  if (s === '' || YAML_SPECIAL.test(s) || /^\s|\s$/.test(s)) {
    return "'" + s.replace(/'/g, "''") + "'";
  }
  return s;
}

export function escapeCsvCell(str) {
  const s = String(str);
  if (/[",\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}
