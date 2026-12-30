(function () {
  try {
    var mirror = localStorage.getItem('ff10Guide.theme.v1');
    var theme = mirror === 'light' ? 'light' : mirror === 'dark' ? 'dark' : null;
    if (!theme) {
      var raw =
        localStorage.getItem('ff10Guide.state.v2:guest') ||
        localStorage.getItem('ff10Guide.state.v2');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.preferences && parsed.preferences.theme === 'light') {
          theme = 'light';
        }
      }
    }
    var resolved = theme === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    if (resolved === 'light') {
      root.classList.remove('dark');
      root.dataset.theme = 'light';
    } else {
      root.classList.add('dark');
      root.dataset.theme = 'dark';
    }
  } catch {
    document.documentElement.classList.add('dark');
    document.documentElement.dataset.theme = 'dark';
  }
})();
