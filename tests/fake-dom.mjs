import assert from 'node:assert/strict';

/** Just enough of a document to build nodes in and to read their text. */
export class Node { constructor(tag) { this.localName = tag; this.kids = []; this.attributes = {}; this.style = { setProperty() {} }; }
  setAttribute(k, v) { this.attributes[k] = String(v); } getAttribute(k) { return this.attributes[k] ?? null; } addEventListener() {}
  append(...x) { for (const y of x) { assert.ok(y !== undefined && y !== null, 'nothing was appended'); this.kids.push(y); } } prepend(...x) { this.kids.unshift(...x); }
  get text() { return this.kids.map((k) => (k instanceof Node ? k.text : String(k))).join(' '); }
  all(test) { return this.kids.flatMap((k) => (k instanceof Node ? [...(test(k) ? [k] : []), ...k.all(test)] : [])); } }
globalThis.document ??= { createElement: (t) => new Node(t), createElementNS: (_, t) => new Node(t), querySelector: () => null, querySelectorAll: () => [] };
