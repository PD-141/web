(function (App) {
  const { $ } = App;
  let x = -100, y = -100, targetX = -100, targetY = -100;
  let active = true;

  function selectPet(pet) {
    const node = $("#cursorPet");
    node.textContent = pet.glyph;
    node.dataset.pet = pet.id;
    App.storage.set("pd.cursorPet", pet.id);
    $("#petPicker").hidden = true;
  }

  function buildPicker() {
    const list = $("#petOptions");
    App.config.pets.forEach((pet) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pet-option";
      button.innerHTML = `<span class="pet-option__glyph"></span><span class="pet-option__name"></span>`;
      $(".pet-option__glyph", button).textContent = pet.glyph;
      $(".pet-option__name", button).textContent = pet.name;
      button.addEventListener("click", () => selectPet(pet));
      list.appendChild(button);
    });
    const saved = App.storage.get("pd.cursorPet", "neko");
    selectPet(App.config.pets.find((pet) => pet.id === saved) || App.config.pets[0]);
  }

  function animate() {
    if (active) {
      x += (targetX - x) * 0.16;
      y += (targetY - y) * 0.16;
      const node = $("#cursorPet");
      node.style.transform = `translate3d(${x + 14}px, ${y + 14}px, 0) rotate(${targetX >= x ? 8 : -8}deg)`;
    }
    requestAnimationFrame(animate);
  }

  function init() {
    buildPicker();
    window.addEventListener("pointermove", (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
    }, { passive: true });
    document.addEventListener("visibilitychange", () => { active = !document.hidden; });
    animate();
  }

  App.petCursor = { init };
})(window.App = window.App || {});
