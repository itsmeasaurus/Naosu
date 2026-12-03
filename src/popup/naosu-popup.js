class NaosuPopup extends HTMLElement {
  showLoading() {
    this.#show(paragraph("status", "Checking…"));
  }

  showError(message) {
    this.#show(paragraph("error", message));
  }

  showResult({ hasChanges, segments, changes }) {
    if (!hasChanges) {
      this.#show(paragraph("status", "No mistakes found."));
      return;
    }
    const corrected = paragraph("corrected");
    corrected.append(...segments.map(segmentNode));
    const list = document.createElement("ul");
    list.className = "changes";
    list.append(...changes.map(changeItem));
    this.#show(corrected, list);
  }

  #show(...nodes) {
    const hint = paragraph("hint", "Esc to close");
    this.replaceChildren(...nodes, hint);
  }
}

function paragraph(className, text = "") {
  const node = document.createElement("p");
  node.className = className;
  node.textContent = text;
  return node;
}

function segmentNode({ type, text }) {
  if (type === "equal") {
    return document.createTextNode(text);
  }
  const node = document.createElement(type === "added" ? "ins" : "del");
  node.textContent = text;
  return node;
}

function changeItem({ original, replacement, reason }) {
  const item = document.createElement("li");
  const from = document.createElement("del");
  from.textContent = original;
  const to = document.createElement("ins");
  to.textContent = replacement;
  const why = paragraph("reason", reason);
  item.append(from, " → ", to, why);
  return item;
}

customElements.define("naosu-popup", NaosuPopup);
