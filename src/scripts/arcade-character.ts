export function mountCharacter(
  host: HTMLElement,
  sound: (cue: string) => void,
) {
  const reply = host.querySelector<HTMLElement>('[data-character-reply]')!;
  const gestureDuration = 1280;
  const replyDelay = 370;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  for (const button of host.querySelectorAll<HTMLButtonElement>(
    'button[data-character-action]',
  )) {
    button.addEventListener('click', () => {
      // Finish lowering the arm before taking another input.
      if (host.dataset.reaction) return;
      host.dataset.reaction = 'wave';
      sound('select');

      const respond = () => {
        reply.textContent = button.dataset.reply ?? '';
      };
      if (motion.matches) respond();
      else setTimeout(respond, replyDelay);

      setTimeout(() => {
        delete host.dataset.reaction;
        reply.textContent = '';
      }, gestureDuration);
    });
  }
}
