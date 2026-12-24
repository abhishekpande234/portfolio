export default (page: ParentNode) => page.querySelectorAll<HTMLElement>('[data-film]').forEach((film) => {
  const video = film.querySelector('video')!;
  const chapters = Array.from(film.querySelectorAll<HTMLButtonElement>('[data-t]'));
  const starts = chapters.map((c) => Number(c.dataset.t));
  const begin = (t?: number) => {
    const first = !('started' in film.dataset);
    film.dataset.started = '';
    video.controls = true;
    if (first) for (const track of video.textTracks) track.mode = 'showing';
    const seek = () => { if (t !== undefined) video.currentTime = t; };
    if (video.readyState >= 1) seek();
    else video.addEventListener('loadedmetadata', seek, { once: true });
    void video.play().catch(() => {}); // the controls are there if the browser says no
    if (first) video.focus({ preventScroll: true });
  };
  film.querySelector('.film-play')!.addEventListener('click', () => begin());
  chapters.forEach((c, i) => c.addEventListener('click', () => begin(starts[i])));
  video.addEventListener('timeupdate', () => {
    chapters.forEach((c, i) => {
      const end = starts[i + 1] ?? video.duration;
      const done = Math.min(1, Math.max(0, (video.currentTime - starts[i]) / (end - starts[i])));
      c.style.setProperty('--done', String(done));
      if (done > 0 && done < 1) c.setAttribute('aria-current', 'true');
      else c.removeAttribute('aria-current');
    });
  });
});
