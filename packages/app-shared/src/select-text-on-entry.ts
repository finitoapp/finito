export function selectTextOnEntry(input: HTMLInputElement): void {
  const valueOnEntry = input.value
  const selectUntilTypedInto = () => {
    if (input.value === valueOnEntry) input.select()
  }
  const selectOnceMouseIsReleased = (event: MouseEvent) => {
    event.preventDefault()
    selectUntilTypedInto()
  }
  const selectAfterSafariTap = () => requestAnimationFrame(selectUntilTypedInto)

  selectUntilTypedInto()
  selectAfterSafariTap()
  input.addEventListener("mouseup", selectOnceMouseIsReleased, { once: true })
}
