const kind = document.querySelector("[name=kind]");
if (kind) {
  function update() {
    const fields = kind.form.elements;
    for (const key of ["price", "date"]) {
      const show =
        key === "price"
          ? kind.value === "Market"
          : ["Lost", "Found", "Events"].includes(kind.value);
      fields[key].required = show;
      fields[key].parentElement.hidden = !show;
    }
    const pdf = kind.value === "Resources";
    fields.file.required = pdf && fields.file.dataset.new === "true";
    fields.file.accept = pdf ? "application/pdf" : "image/jpeg,image/png";
    document.querySelector("#tag").firstChild.textContent = pdf
      ? "Branch, semester & subject"
      : "Location";
  }
  kind.onchange = update;
  update();
}
document.querySelector(".delete")?.form.addEventListener("submit", (e) => {
  if (!confirm("Delete this post permanently?")) e.preventDefault();
});
