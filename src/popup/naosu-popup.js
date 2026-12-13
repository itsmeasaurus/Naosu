class NaosuPopup extends HTMLElement {
  showLoading() {
    this.#show([paragraph("status", "Checking…")]);
  }

  showError(message) {
    this.#show([paragraph("error", message)]);
  }

  showResult({ hasChanges, segments, changes }) {
    if (!hasChanges) {
      this.#show([paragraph("status", "No mistakes found.")]);
      return;
    }
    const corrected = paragraph("corrected");
    corrected.append(...segments.map(segmentNode));
    const list = document.createElement("ul");
    list.className = "changes";
    list.append(...changes.map(changeItem));
    this.#show([corrected, list], [this.#acceptButton(), hint("Enter to accept, Esc to close")]);
  }

  #show(content, footerContent = [hint("Esc to close")]) {
    const footer = document.createElement("div");
    footer.className = "footer";
    footer.append(...footerContent);
    this.replaceChildren(...content, footer);
  }

  #acceptButton() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "accept";
    button.textContent = "Accept";
    // A focused button is clicked on Enter key down, which would bypass the key up handling
    // in main.js, so the button is never given keyboard focus.
    button.tabIndex = -1;
    button.addEventListener("click", () => this.dispatchEvent(new Event("accept")));
    return button;
  }
}

function paragraph(className, text = "") {
  const node = document.createElement("p");
  node.className = className;
  node.textContent = text;
  return node;
}

function hint(text) {
  return paragraph("hint", text);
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
