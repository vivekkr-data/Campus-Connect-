const root = document.documentElement;
root.dataset.theme = localStorage.getItem("theme") || "light";
window.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("theme");
  function icon() {
    button.firstChild.className =
      root.dataset.theme === "dark" ? "bi bi-sun" : "bi bi-moon-stars";
  }
  icon();
  button.onclick = () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", root.dataset.theme);
    icon();
  };
});
