(function () {
  var players = Array.prototype.slice.call(document.querySelectorAll('[data-player]'));

  players.forEach(function (box) {
    var video = box.querySelector('video');
    var button = box.querySelector('.play-layer');
    var streamUrl = video ? video.getAttribute('data-stream') : '';
    var hlsInstance = null;
    var initialized = false;

    function initialize() {
      if (!video || !streamUrl || initialized) {
        return;
      }

      initialized = true;
      box.classList.add('is-loading');

      if (window.Hls && window.Hls.isSupported()) {
        hlsInstance = new window.Hls({
          enableWorker: true,
          lowLatencyMode: false
        });
        hlsInstance.loadSource(streamUrl);
        hlsInstance.attachMedia(video);
        hlsInstance.on(window.Hls.Events.MANIFEST_PARSED, function () {
          box.classList.remove('is-loading');
        });
        hlsInstance.on(window.Hls.Events.ERROR, function () {
          box.classList.remove('is-loading');
        });
      } else {
        video.src = streamUrl;
        video.addEventListener('loadedmetadata', function () {
          box.classList.remove('is-loading');
        }, { once: true });
        video.addEventListener('error', function () {
          box.classList.remove('is-loading');
        }, { once: true });
      }
    }

    function playMovie() {
      if (!video) {
        return;
      }

      initialize();

      var playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {
          box.classList.remove('is-playing');
        });
      }
    }

    if (button) {
      button.addEventListener('click', playMovie);
    }

    if (video) {
      video.addEventListener('play', function () {
        box.classList.add('is-playing');
        box.classList.remove('is-loading');
      });

      video.addEventListener('pause', function () {
        if (!video.ended) {
          box.classList.remove('is-playing');
        }
      });

      video.addEventListener('ended', function () {
        box.classList.remove('is-playing');
      });

      video.addEventListener('click', function () {
        if (video.paused) {
          playMovie();
        } else {
          video.pause();
        }
      });
    }

    window.addEventListener('beforeunload', function () {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
    });
  });
})();
