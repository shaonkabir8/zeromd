import { parse } from '../utils/yamlMini.js';

export function fromYml(yaml) {
  const obj = parse(String(yaml));
  if (obj && typeof obj === 'object' && obj._meta && obj.ast) return obj.ast;
  if (obj && typeof obj === 'object' && obj.type) return obj;
  throw new Error('fromYml: not a valid AST document');
}
