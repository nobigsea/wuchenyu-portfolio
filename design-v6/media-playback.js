// Only choose mobile encodes that are part of the published site.
const portfolioMobileVideos = new Set([
  'film-promo-montage.web-preview.mp4',
  '1154b42f5dd54fd18bc4d599dba766b8.mp4',
  '2031691df40644b680dadf8b86a7753f.mp4',
  '27d2fb350e90484e81b1c260513d3edd.mp4',
  '35ba6a730414476cb81e7736a7b60c30.mp4',
  '5b1f7af11e6446e391457d34fb29b5f8.mp4',
  '6cf71bf3d75c433db4605ba36923e69e.web-preview.mp4',
  '720565d8acb14707aa8c19503e805cf8.mp4',
  '7fdc71ef912e4d6ba58f03caf13825e2.mp4',
  'ac54fd56486f468dab3c6284501f4af0.mp4',
  'd3369014ab564b39a8b5e283b58c7696.mp4',
  'e910df9d1cb94fe3940ea3de5db4101e.mp4',
  'ec327523accd45d3b1d22beda9970994.web-preview.mp4',
  'f0bbbe02515f4622ad8bb38a20d61d86.web-preview.mp4',
  'fecdb119dfa94410be8633b9794c4a53.mp4',
  'v284f1ab19719421aac511664634823.mp4',
  'v2b1e5271dea488aefbab1f81ff7cc8.web-preview.mp4',
]);

// Start the request and playback inside the tap so mobile browsers retain user activation.
window.mountPortfolioVideo = (video, src, poster, title, openPreview) => {
  video.preload = 'none';
  video.playsInline = true;
  video.controls = false;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'portfolio-video-start';
  button.setAttribute('aria-label', '播放' + title);
  const cover = document.createElement('img');
  cover.alt = '';
  cover.loading = 'lazy';
  cover.decoding = 'async';
  if (poster) cover.src = poster;
  const icon = document.createElement('span');
  icon.className = 'portfolio-video-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '▶';
  const status = document.createElement('span');
  status.className = 'portfolio-video-status';
  status.setAttribute('role', 'status');
  button.append(cover, icon, status);
  video.after(button);
  if (openPreview) {
    button.addEventListener('click', openPreview);
    return;
  }

  let deadline;
  let attempt = 0;
  let disposed = false;
  let retry = false;
  const filename = src.startsWith('media/') ? src.slice(6) : '';
  const compact = portfolioMobileVideos.has(filename)
    ? src.replace(/(?:\.web-preview)?\.mp4$/, '.mobile-fast.mp4') : src;
  const clearDeadline = () => clearTimeout(deadline);
  const showRetry = (message = '加载失败，点击重试') => {
    if (disposed) return;
    clearDeadline();
    attempt++;
    retry = true;
    video.pause();
    video.controls = false;
    button.hidden = false;
    button.disabled = false;
    status.textContent = message;
  };
  const armDeadline = () => {
    clearDeadline();
    deadline = setTimeout(() => showRetry('加载超时，点击重试'), 20000);
  };
  video.addEventListener('error', () => showRetry());
  video.addEventListener('playing', () => {
    clearDeadline();
    video.controls = true;
    button.hidden = true;
    button.disabled = false;
    status.textContent = '';
  });
  // Also recover when a video stalls after playback has begun.
  video.addEventListener('waiting', () => { if (!video.paused) armDeadline(); });
  video.addEventListener('pause', clearDeadline);
  video.addEventListener('ended', () => {
    clearDeadline();
    video.controls = false;
    button.hidden = false;
  });
  const play = () => {
    if (disposed) return;
    const currentAttempt = ++attempt;
    button.hidden = false;
    button.disabled = true;
    status.textContent = '正在加载视频…';
    // The same source policy is used by case videos and the work dialog.
    const playbackSource = matchMedia('(max-width: 760px)').matches || retry ? compact : src;
    if (video.getAttribute('src') !== playbackSource || retry || video.error) {
      video.src = playbackSource;
      video.load();
    }
    armDeadline();
    const pending = video.play();
    pending?.catch(error => {
      if (disposed || currentAttempt !== attempt) return;
      showRetry(error.name === 'NotAllowedError' ? '点击播放视频' : '加载失败，点击重试');
    });
  };
  button.addEventListener('click', play);
  return {
    play,
    destroy() {
      disposed = true;
      attempt++;
      clearDeadline();
      video.pause();
      video.removeAttribute('src');
      video.load();
      button.remove();
    },
  };
};
