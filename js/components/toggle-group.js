// A group of buttons where one is pressed: view tabs, "Wait from", "Group by".
// Each button carries its value in a data attribute, e.g. data-basis="origin".

// buttons: the buttons; attr: the data attribute name ("basis" for data-basis).
// onPick(value) runs when the reader picks a different button.
export function toggleGroup(buttons, attr, onPick) {
  const list = [...buttons];
  const set = (value) => list.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[attr] === value)));
  list.forEach((b) => b.addEventListener("click", () => {
    if (b.disabled || b.getAttribute("aria-pressed") === "true") return;
    set(b.dataset[attr]);
    onPick(b.dataset[attr]);
  }));
  return { set };
}
