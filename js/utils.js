(function (App) {
  const pad = (value) => String(value).padStart(2, "0");

  let formatter = null;

  function getFormatter() {
    if (!formatter) {
      formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: App.config.profile.timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    }
    return formatter;
  }

  App.$ = (selector, root = document) => root.querySelector(selector);
  App.$$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  App.sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  App.pad = pad;

  App.storage = {
    get(key, fallback = null) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : value;
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        return;
      }
    }
  };

  App.session = {
    set(key, value) {
      try {
        sessionStorage.setItem(key, value);
      } catch (error) {
        return;
      }
    },
    take(key) {
      try {
        const value = sessionStorage.getItem(key);
        sessionStorage.removeItem(key);
        return value;
      } catch (error) {
        return null;
      }
    }
  };

  App.time = {
    parts(date = new Date()) {
      const map = {};
      getFormatter().formatToParts(date).forEach((part) => {
        map[part.type] = part.value;
      });
      return {
        year: Number(map.year),
        month: Number(map.month),
        day: Number(map.day),
        hour: Number(map.hour),
        minute: Number(map.minute),
        second: Number(map.second)
      };
    },
    date(date = new Date()) {
      const p = App.time.parts(date);
      return `${pad(p.day)}/${pad(p.month)}/${p.year}`;
    },
    dateTime(date = new Date()) {
      const p = App.time.parts(date);
      return `${pad(p.day)}/${pad(p.month)}/${p.year} ${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`;
    },
    age(birth, date = new Date()) {
      const p = App.time.parts(date);
      const reached = p.month > birth.month || (p.month === birth.month && p.day >= birth.day);
      return p.year - birth.year - (reached ? 0 : 1);
    }
  };

  App.copyText = async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      void error;
    }

    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.appendChild(area);
    area.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    area.remove();
    return copied;
  };
})(window.App = window.App || {});
