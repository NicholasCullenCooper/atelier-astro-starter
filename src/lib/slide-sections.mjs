// A top-level Markdown rule starts the next slide. Keep MDX imports at the root.
export default function slideSections() {
  return (tree, file) => {
    if (!file.path?.replaceAll('\\', '/').includes('/src/content/slides/')) return;
    const declarations = [];
    const groups = [[]];
    for (const node of tree.children) {
      if (node.type === 'mdxjsEsm') declarations.push(node);
      else if (node.type === 'element' && node.tagName === 'hr') groups.push([]);
      else groups[groups.length - 1].push(node);
    }
    const slides = groups.filter(group => group.some(node => node.type !== 'text' || node.value.trim()));
    tree.children = [...declarations, ...slides.map((children, index) => ({
      type: 'element', tagName: 'section',
      properties: { className: ['deck-slide'], id: 'slide-' + (index + 1), ariaLabel: 'Slide ' + (index + 1) },
      children,
    }))];
  };
}
