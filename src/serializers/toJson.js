function sortedReplacer(key, value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = value[k];
    return out;
  }
  return value;
}

export function toJson(ast, opts = {}) {
  const pretty = opts.pretty !== false;
  const body = pretty ? JSON.stringify(ast, sortedReplacer, 2) : JSON.stringify(ast, sortedReplacer);
  if (opts.lossless) {
    const wrapper = { _meta: { source: 'md', format: 'json', version: '1.0.0' }, ast };
    return pretty ? JSON.stringify(wrapper, sortedReplacer, 2) : JSON.stringify(wrapper, sortedReplacer);
  }
  return body;
}
