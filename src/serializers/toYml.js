import { dump } from '../utils/yamlMini.js';

export function toYml(ast, opts = {}) {
  let obj = ast;
  if (opts.lossless) {
    obj = { _meta: { source: 'md', format: 'yml', version: '1.0.0' }, ast };
  }
  return '# md-nexus-zero yaml\n' + dump(obj) + '\n';
}
