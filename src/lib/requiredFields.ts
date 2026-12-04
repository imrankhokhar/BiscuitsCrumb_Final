function isTextControl(el: Element): el is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement {
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true
  if (!(el instanceof HTMLInputElement)) return false
  return !['checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'image', 'hidden', 'range', 'color'].includes(el.type)
}

function labelText(el: Element) {
  const label = el.closest('label')
  if (!label) return 'This field'
  const copy = label.cloneNode(true) as HTMLElement
  copy.querySelectorAll('input, textarea, select, button, svg').forEach((node) => node.remove())
  return copy.textContent?.replace(/\s+/g, ' ').trim() || 'This field'
}

/** A required text field is empty when it has no character other than spaces. */
export function installRequiredFields() {
  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target
      if (!(form instanceof HTMLFormElement)) return
      let first: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null = null
      for (const el of form.querySelectorAll('input, textarea, select')) {
        if (!isTextControl(el)) continue
        if (!el.required || el.disabled || el.value.trim()) {
          el.setCustomValidity('')
          continue
        }
        el.setCustomValidity(`${labelText(el)} is required`)
        first ??= el
      }
      if (!first) return
      event.preventDefault()
      event.stopPropagation()
      first.reportValidity()
    },
    true,
  )

  document.addEventListener(
    'input',
    (event) => {
      const el = event.target
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
        if (el.value.trim()) el.setCustomValidity('')
      }
    },
    true,
  )
}
