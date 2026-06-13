(function () {
  function isMoviePage() {
    return /\/movies\//.test(window.location.pathname.replace(/\\/g, "/"));
  }

  function pathPrefix() {
    return isMoviePage() ? "../" : "./";
  }

  function normalize(text) {
    return String(text || "").toLowerCase().trim();
  }

  function createSearchResult(item) {
    var prefix = pathPrefix();
    var link = document.createElement("a");
    link.className = "search-result-item";
    link.href = prefix + item.url;
    link.innerHTML = "<img src=\"" + prefix + item.cover + "\" alt=\"" + escapeHtml(item.title) + "\"><div><strong>" + escapeHtml(item.title) + "</strong><span>" + escapeHtml(item.year + " · " + item.region + " · " + item.type) + "</span><span>" + escapeHtml(item.genre) + "</span></div>";
    return link;
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function setupGlobalSearch() {
    var input = document.getElementById("site-search");
    var box = document.getElementById("search-results");
    if (!input || !box || !Array.isArray(movieSearchIndex)) {
      return;
    }

    input.addEventListener("input", function () {
      var query = normalize(input.value);
      box.innerHTML = "";
      if (!query) {
        box.classList.remove("is-open");
        return;
      }

      var tokens = query.split(/\s+/).filter(Boolean);
      var results = movieSearchIndex.filter(function (item) {
        var haystack = normalize([item.title, item.year, item.type, item.region, item.genre].join(" "));
        return tokens.every(function (token) {
          return haystack.indexOf(token) !== -1;
        });
      }).slice(0, 18);

      results.forEach(function (item) {
        box.appendChild(createSearchResult(item));
      });

      if (!results.length) {
        var empty = document.createElement("div");
        empty.className = "search-result-item";
        empty.innerHTML = "<div></div><div><strong>没有找到匹配影片</strong><span>可尝试输入片名、年份、地区或类型</span></div>";
        box.appendChild(empty);
      }

      box.classList.add("is-open");
    });

    document.addEventListener("click", function (event) {
      if (!box.contains(event.target) && event.target !== input) {
        box.classList.remove("is-open");
      }
    });
  }

  function setupMobileNav() {
    var button = document.querySelector(".mobile-toggle");
    var nav = document.querySelector(".mobile-nav");
    if (!button || !nav) {
      return;
    }

    button.addEventListener("click", function () {
      nav.classList.toggle("is-open");
    });
  }

  function setupHero() {
    var slider = document.querySelector(".hero-slider");
    if (!slider) {
      return;
    }

    var slides = Array.prototype.slice.call(slider.querySelectorAll(".hero-slide"));
    var dots = Array.prototype.slice.call(slider.querySelectorAll(".hero-dot"));
    var prev = slider.querySelector(".hero-prev");
    var next = slider.querySelector(".hero-next");
    var index = 0;
    var timer = null;

    function show(nextIndex) {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        slide.classList.toggle("is-active", i === index);
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === index);
      });
    }

    function start() {
      stop();
      timer = window.setInterval(function () {
        show(index + 1);
      }, 5200);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
      }
    }

    if (prev) {
      prev.addEventListener("click", function () {
        show(index - 1);
        start();
      });
    }

    if (next) {
      next.addEventListener("click", function () {
        show(index + 1);
        start();
      });
    }

    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        show(i);
        start();
      });
    });

    slider.addEventListener("mouseenter", stop);
    slider.addEventListener("mouseleave", start);
    start();
  }

  function setupLocalFilters() {
    var input = document.querySelector(".local-filter");
    var buttons = Array.prototype.slice.call(document.querySelectorAll(".filter-button"));
    var cards = Array.prototype.slice.call(document.querySelectorAll(".searchable-card"));
    if (!cards.length) {
      return;
    }

    var activeYear = "all";

    function apply() {
      var query = normalize(input ? input.value : "");
      cards.forEach(function (card) {
        var haystack = normalize([
          card.getAttribute("data-title"),
          card.getAttribute("data-year"),
          card.getAttribute("data-type"),
          card.getAttribute("data-region"),
          card.getAttribute("data-genre")
        ].join(" "));
        var yearMatch = activeYear === "all" || card.getAttribute("data-year") === activeYear;
        var queryMatch = !query || haystack.indexOf(query) !== -1;
        card.classList.toggle("is-filtered-out", !(yearMatch && queryMatch));
      });
    }

    if (input) {
      input.addEventListener("input", apply);
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        buttons.forEach(function (item) {
          item.classList.remove("is-active");
        });
        button.classList.add("is-active");
        activeYear = button.getAttribute("data-filter-year") || "all";
        apply();
      });
    });
  }

  window.initializePlayer = function (videoUrl) {
    var video = document.querySelector(".movie-video");
    var cover = document.querySelector(".player-cover");
    if (!video || !videoUrl) {
      return;
    }

    var loaded = false;
    var hlsInstance = null;

    function attach() {
      if (loaded) {
        return;
      }
      loaded = true;
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = videoUrl;
      } else if (window.Hls && window.Hls.isSupported()) {
        hlsInstance = new window.Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 90
        });
        hlsInstance.loadSource(videoUrl);
        hlsInstance.attachMedia(video);
      } else {
        video.src = videoUrl;
      }
      video.controls = true;
    }

    function play() {
      attach();
      if (cover) {
        cover.classList.add("is-hidden");
      }
      var request = video.play();
      if (request && typeof request.catch === "function") {
        request.catch(function () {});
      }
    }

    if (cover) {
      cover.addEventListener("click", play);
    }

    video.addEventListener("click", function () {
      if (!loaded) {
        play();
      }
    });

    window.addEventListener("beforeunload", function () {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    });
  };

  document.addEventListener("DOMContentLoaded", function () {
    setupMobileNav();
    setupGlobalSearch();
    setupHero();
    setupLocalFilters();
  });
})();
