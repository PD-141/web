(function (App) {
  App.preload = function preload(sources, onProgress) {
    const total = sources.length;
    let loaded = 0;

    if (total === 0) {
      onProgress(1);
      return Promise.resolve();
    }

    return Promise.all(
      sources.map(
        (src) =>
          new Promise((resolve) => {
            const image = new Image();
            const finish = () => {
              loaded += 1;
              onProgress(loaded / total);
              resolve();
            };
            image.onload = finish;
            image.onerror = finish;
            image.src = src;
          })
      )
    );
  };
})(window.App = window.App || {});
