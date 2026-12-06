export function find<ElementType extends Element = HTMLElement>(selector: string, root: ParentNode = document): ElementType {
  const element = root.querySelector<ElementType>(selector)
  if (!element) throw new Error(`Falta el elemento ${selector}`)
  return element
}
