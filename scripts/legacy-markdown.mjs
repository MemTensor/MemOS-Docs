const componentTypes = new Set(['containerComponent', 'leafComponent', 'textComponent', 'componentContainerSection']);
const calloutTypes = {
  note: 'info', info: 'info', tip: 'info', warning: 'warn', caution: 'error', alert: 'info', callout: 'info',
};

function jsx(name, children = [], props = {}, inline = false) {
  return {
    type: inline ? 'mdxJsxTextElement' : 'mdxJsxFlowElement',
    name,
    attributes: Object.entries(props).flatMap(([name, value]) =>
      value == null ? [] : [{ type: 'mdxJsxAttribute', name, value: String(value) }]),
    children,
  };
}

function codeTabs(children) {
  const used = new Set();
  const tabs = children.filter((node) => node.type === 'code').map((node) => {
    const title = node.meta?.match(/\[(.+?)\]/)?.[1] ?? node.lang ?? 'Code';
    let label = title;
    for (let i = 2; used.has(label); i++) label = title + ' (' + i + ')';
    used.add(label);
    return jsx('Tab', [node], { value: label });
  });
  const other = children.filter((node) => node.type !== 'code');
  return tabs.length ? [jsx('CodeTabs', tabs, { labels: JSON.stringify([...used]) }), ...other] : other;
}

function steps(children, depth) {
  const groups = [];
  let group;
  for (const child of children) {
    if (!group || (child.type === 'heading' && child.depth === depth)) {
      group = [];
      groups.push(group);
    }
    group.push(child);
  }
  return jsx('Steps', groups.map((group) => jsx('Step', group)));
}

function transform(node, plain) {
  if (node.children) node.children = node.children.flatMap((child) => transform(child, plain));
  if (node.type === 'code' && node.lang === 'mermaid' && !plain) {
    return jsx('Mermaid', [], { chart: node.value });
  }
  if (!componentTypes.has(node.type)) return node;
  const children = node.children ?? [];
  const attrs = node.data?.hProperties ?? node.attributes ?? {};
  const inline = node.type === 'textComponent';
  const { name } = node;

  if (plain) {
    if (name === 'base64-image' || name === 'Base64Image') {
      const image = { type: 'image', url: attrs.src, alt: attrs.alt ?? '' };
      return inline ? image : { type: 'paragraph', children: [image] };
    }
    if (name === 'card' && attrs.title && attrs.to) {
      return [{ type: 'paragraph', children: [
        { type: 'link', url: attrs.to, children: [{ type: 'text', value: attrs.title }] },
      ] }, ...children];
    }
    if (name === 'accordion-item' && attrs.label) {
      return [{ type: 'paragraph', children: [{ type: 'strong', children: [
        { type: 'text', value: attrs.label },
      ] }] }, ...children];
    }
    return children;
  }

  if (name in calloutTypes) {
    const color = attrs.color ?? attrs.type;
    const variant = { warning: 'warn', warn: 'warn', error: 'error', success: 'success', info: 'info' };
    const type = variant[color] ?? calloutTypes[name];
    return jsx('LegacyCallout', children, { type, title: attrs.title, href: attrs.to });
  }
  switch (name) {
    case 'steps': return steps(children, Number(attrs.level ?? 3));
    case 'code-group': return codeTabs(children);
    case 'card-group': return jsx('Cards', children);
    case 'card': return jsx('LegacyCard', children, { title: attrs.title, href: attrs.to ?? attrs.href, target: attrs.target });
    case 'accordion': return jsx('DisclosureGroup', children);
    case 'accordion-item': return jsx('Disclosure', children, { label: attrs.label ?? attrs.title });
    case 'badge': return jsx('Badge', children, {}, inline);
    case 'span': return jsx('span', children, {
      id: attrs.id,
      className: attrs.style === 'white-space: nowrap' ? 'whitespace-nowrap' : undefined,
    }, inline);
    case 'Base64Image':
    case 'base64-image': return jsx('LegacyImage', [], { src: attrs.src, alt: attrs.alt }, inline);
    default: return children;
  }
}

export function legacyMarkdown({ plain = false } = {}) {
  return (tree) => { transform(tree, plain); };
}
