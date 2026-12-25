(function (App) {
  const $ = (selector) => document.querySelector(selector);
  const petNames = [
    "neko", "ace", "air", "black", "blue", "calico", "colourful", "dave",
    "dog", "earth", "fancy", "fire", "ghetto", "ghost", "jess", "lucky",
    "lucy", "marmalade", "mermaid", "mike", "moka", "neon", "orange",
    "peach", "pink", "rainbow", "robot", "royal", "silversky", "socks",
    "spirit", "tabby", "usa", "valentine", "water"
  ];
  const displayNames = {
    neko: "Neko (mặc định)", ace: "Ace", air: "Air", black: "Black", blue: "Blue",
    calico: "Calico", colourful: "Colourful", dave: "Dave", dog: "Dog", earth: "Earth",
    fancy: "Fancy", fire: "Fire", ghetto: "Ghetto", ghost: "Ghost", jess: "Jess",
    lucky: "Lucky", lucy: "Lucy", marmalade: "Marmalade", mermaid: "Mermaid", mike: "Mike",
    moka: "Moka", neon: "Neon", orange: "Orange", peach: "Peach", pink: "Pink",
    rainbow: "Rainbow", robot: "Robot", royal: "Royal", silversky: "Silver Sky",
    socks: "Socks", spirit: "Spirit", tabby: "Tabby", usa: "USA", valentine: "Valentine", water: "Water"
  };

  let NekoClass = null;
  let currentNeko = null;
  let currentPet = "neko";

  function imagePath(name) {
    return `assets/images/pets/${name}.png`;
  }

  function choosePet(name) {
    if (!petNames.includes(name)) name = "neko";
    currentPet = name;
    if (currentNeko) currentNeko.destroy();
    if (NekoClass) {
      currentNeko = new NekoClass({
        nekoName: "pd-profile-neko",
        nekoImageUrl: imagePath(name),
        initialPosX: 42,
        initialPosY: Math.max(42, window.innerHeight - 42)
      });
      currentNeko.init();
    }
    try { localStorage.setItem("pd.cursorPet", name); } catch (_) {}
    const toggle = $("#petToggle");
    if (toggle) {
      toggle.title = `Pet cursor: ${displayNames[name] || name}`;
      toggle.setAttribute("aria-label", `Đổi pet cursor. Đang chọn ${displayNames[name] || name}`);
      toggle.innerHTML = `<img src="${imagePath(name)}" alt="" />`;
    }
    const picker = $("#petPicker");
    if (picker) picker.hidden = true;
    const active = document.querySelector(".pet-option.is-selected");
    if (active) active.classList.remove("is-selected");
    const selected = document.querySelector(`.pet-option[data-pet="${name}"]`);
    if (selected) selected.classList.add("is-selected");
  }

  function buildPicker() {
    const list = $("#petOptions");
    if (!list) return;
    list.replaceChildren();
    petNames.forEach((name) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pet-option";
      button.dataset.pet = name;
      const img = document.createElement("img");
      img.className = "pet-option__image";
      img.src = imagePath(name);
      img.alt = "";
      img.loading = "lazy";
      const label = document.createElement("span");
      label.className = "pet-option__name";
      label.textContent = displayNames[name] || name;
      button.append(img, label);
      button.addEventListener("click", () => choosePet(name));
      list.appendChild(button);
    });
  }

  async function init() {
    $("#petToggle").hidden = App.config.petButton !== "on";
    buildPicker();
    try {
      const module = await import("./neko.js");
      NekoClass = module.Neko;
      let saved = "neko";
      try { saved = localStorage.getItem("pd.cursorPet") || "neko"; } catch (_) {}
      choosePet(petNames.includes(saved) ? saved : "neko");
    } catch (error) {
      console.error("Không thể khởi tạo Neko cursor:", error);
      choosePet("neko");
    }
  }

  App.petCursor = { init, choosePet };
})(window.App = window.App || {});
