export function fromJson(input) {
  const obj = typeof input === 'string' ? JSON.parse(input) : input;
  if (obj && typeof obj === 'object' && obj._meta && obj.ast) return obj.ast;
  if (obj && typeof obj === 'object' && obj.type) return obj;
  throw new Error('fromJson: not a valid AST document');
}
