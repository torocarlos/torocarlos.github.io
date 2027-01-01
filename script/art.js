const gallery = document.querySelector('.art-gallery');

if (gallery) {
  const track = gallery.querySelector('.art-grid');
  const slides = [...track.children];
  const modal = document.createElement('dialog');
  modal.className = 'art-lightbox art-carousel';
  modal.dataset.i18nLabel = 'viewer';
  modal.setAttribute('aria-label', 'Artwork viewer');
  modal.innerHTML = `<button type="button" class="art-lightbox__close" aria-label="Close artwork viewer" data-i18n-label="closeViewer">×</button>
    <div class="art-lightbox__stage"></div>
    <div class="art-carousel__controls">
      <button type="button" class="art-carousel__arrow" aria-label="Previous artwork in viewer" data-i18n-label="prevArtwork">←</button>
      <div class="art-carousel__thumbnails" role="group" aria-label="Choose an artwork in viewer" data-i18n-label="chooseArtwork"></div>
      <button type="button" class="art-carousel__arrow" aria-label="Next artwork in viewer" data-i18n-label="nextArtwork">→</button>
    </div>
    <p class="art-lightbox__count" aria-live="polite" aria-atomic="true"><span class="sr-only"></span><span></span></p>`;
  document.body.append(modal);
  const stage = modal.querySelector('.art-lightbox__stage');
  const modalThumbnails = modal.querySelector('.art-carousel__thumbnails');
  const closeButton = modal.querySelector('.art-lightbox__close');
  const counter = modal.querySelector('.art-lightbox__count');
  document.addEventListener('portfolio:language', () => {
    stage.querySelector('video')?.dispatchEvent(new Event('timeupdate'));
    if (modal.open) updateCounter();
  });
  let modalIndex = 0;
  let opener;
  let previousOverflow;

  function updateCounter() {
    const media = slides[modalIndex].querySelector('img, video');
    counter.firstElementChild.textContent = media.dataset.artwork + ', ';
    counter.lastElementChild.textContent = (modalIndex + 1) + ' / ' + slides.length;
  }

  function labelArtwork(button, media, action) {
    button.dataset.artwork = media.dataset.artwork;
    button.dataset.i18nLabel = action + (media.tagName === 'VIDEO' ? 'Video' : 'Artwork');
    button.setAttribute('aria-label', t(button.dataset.i18nLabel, button.dataset.artwork));
  }

  function showArtwork(index) {
    modalThumbnails.children[modalIndex]?.removeAttribute('aria-current');
    modalIndex = (index + slides.length) % slides.length;
    stage.querySelector('video')?.pause();
    const media = slides[modalIndex].querySelector('img, video').cloneNode(true);
    if (media.tagName === 'VIDEO') {
      // Only thumbnails use a time fragment. Start the viewer at the beginning.
      media.src = media.src.split('#t=')[0];
      media.controls = false;
      media.muted = false;
      // The play button is the keyboard control for the video.
      const description = slides[modalIndex].querySelector('[id^="video-description-"]').cloneNode(true);
      description.id = 'viewer-description';
      media.setAttribute('aria-describedby', description.id);
      media.removeAttribute('aria-hidden');
      const player = document.createElement('div');
      player.className = 'art-video';
      const controls = document.createElement('div');
      controls.className = 'art-video__controls';
      controls.innerHTML = `<button type="button" aria-label="Play video" data-i18n-label="play"></button>
        <input type="range" class="art-video__seek" aria-label="Video progress" data-i18n-label="progress" min="0" max="100" step="0.1" value="0">
        <span class="art-video__time">0:00</span>`;
      const play = controls.querySelector('button');
      const playIcon = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 4v16l13-8z"/></svg>';
      const pauseIcon = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect fill="currentColor" x="6" y="4" width="4" height="16" rx="1"/><rect fill="currentColor" x="14" y="4" width="4" height="16" rx="1"/></svg>';
      play.innerHTML = playIcon;
      const seek = controls.querySelector('.art-video__seek');
      const time = controls.querySelector('.art-video__time');
      const formatTime = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
      function togglePlay() {
        if (media.paused) media.play().catch(() => {});
        else media.pause();
      }
      play.addEventListener('click', togglePlay);
      media.addEventListener('click', togglePlay);
      function updatePlayback() {
        play.innerHTML = media.paused ? playIcon : pauseIcon;
        play.dataset.i18nLabel = media.paused ? 'play' : 'pause';
        play.setAttribute('aria-label', t(play.dataset.i18nLabel));
      }
      media.addEventListener('play', updatePlayback);
      media.addEventListener('pause', updatePlayback);
      function updateProgress() {
        seek.value = media.duration ? media.currentTime / media.duration * 100 : 0;
        time.textContent = formatTime(media.currentTime);
        seek.setAttribute('aria-valuetext', `${time.textContent} ${t('of')} ${formatTime(Number.isFinite(media.duration) ? media.duration : 0)}`);
      }
      media.addEventListener('loadedmetadata', updateProgress);
      media.addEventListener('timeupdate', updateProgress);
      seek.addEventListener('input', () => {
        if (Number.isFinite(media.duration)) media.currentTime = Number(seek.value) / 100 * media.duration;
      });
      media.setAttribute('disablepictureinpicture', '');
      media.setAttribute('disableremoteplayback', '');
      media.setAttribute('controlslist', 'nofullscreen nodownload noplaybackrate noremoteplayback');
      localize(controls);
      updateProgress();
      player.append(media, description, controls);
      stage.replaceChildren(player);
    } else {
      stage.replaceChildren(media);
    }
    updateCounter();
    const thumbnailFocused = modalThumbnails.contains(document.activeElement);
    const current = modalThumbnails.children[modalIndex];
    current.setAttribute('aria-current', 'true');
    if (thumbnailFocused) current.focus({preventScroll: true});
    current.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  function openArtwork(index, trigger) {
    opener = trigger;
    track.querySelectorAll('video').forEach(video => video.pause());
    if (!modalThumbnails.childElementCount) buildThumbnails();
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modal.showModal();
    showArtwork(index);
    closeButton.focus();
  }
  closeButton.addEventListener('click', () => modal.close());
  modal.querySelector('[data-i18n-label="prevArtwork"]').addEventListener('click', () => showArtwork(modalIndex - 1));
  modal.querySelector('[data-i18n-label="nextArtwork"]').addEventListener('click', () => showArtwork(modalIndex + 1));
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('keydown', event => {
    if (['VIDEO', 'INPUT'].includes(event.target.tagName)) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showArtwork(modalIndex + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  modal.addEventListener('close', () => {
    stage.querySelector('video')?.pause();
    stage.replaceChildren();
    document.body.style.overflow = previousOverflow;
    opener?.focus({preventScroll: true});
  });

  slides.forEach((slide, index) => {
    const media = slide.querySelector('img, video');
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'art-grid__open';
    labelArtwork(openButton, media, 'open');
    openButton.setAttribute('aria-haspopup', 'dialog');
    media.replaceWith(openButton);
    openButton.append(media);
    if (media.tagName === 'VIDEO') {
      media.controls = false;
      media.muted = true;
      media.playsInline = true;
      media.setAttribute('aria-hidden', 'true');
      openButton.setAttribute('aria-describedby', media.getAttribute('aria-describedby'));
      const src = media.getAttribute('src') || media.querySelector('source')?.getAttribute('src');
      media.preload = 'metadata';
      // The native fallback link is only needed before enhancement.
      media.replaceChildren();
      media.src = src + '#t=0.1';
      media.addEventListener('loadedmetadata', () => { media.currentTime = Math.min(0.1, media.duration / 2); }, {once: true});
      const badge = document.createElement('span');
      badge.className = 'video-badge';
      badge.textContent = '▶';
      badge.setAttribute('aria-hidden', 'true');
      openButton.append(badge);
    }
    openButton.addEventListener('click', () => openArtwork(index, openButton));
  });

  // Build viewer thumbnails on first open and reuse them across visits.
  function buildThumbnails() {
    slides.forEach((slide, index) => {
      const media = slide.querySelector('img, video');
      const thumbnail = document.createElement('button');
      thumbnail.type = 'button';
      labelArtwork(thumbnail, media, 'show');
      const preview = media.cloneNode(true);
      preview.setAttribute('aria-hidden', 'true');
      preview.removeAttribute('aria-describedby');
      preview.removeAttribute('aria-label');
      delete preview.dataset.i18nLabel;
      if (preview.tagName === 'IMG') {
        delete preview.dataset.i18nAlt;
        preview.alt = '';
      }
      thumbnail.append(preview);
      if (media.tagName === 'VIDEO') thumbnail.append(slide.querySelector('.video-badge').cloneNode(true));
      thumbnail.addEventListener('click', () => showArtwork(index));
      modalThumbnails.append(thumbnail);
    });
  }
}
