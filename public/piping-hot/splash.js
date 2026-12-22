"use strict";
/* The splash sits in front of the menu and is added around the game: the game's own files are as the prompt left them. */
{
  const enter = document.getElementById("enter"), body = document.body;
  enter.addEventListener("click", () => {
    Sound.wake(); Sound.fx("dash");
    body.classList.replace("splash", "sent");
    document.getElementById("play").focus({ preventScroll: true });
    setTimeout(() => { document.getElementById("splash").hidden = true; body.classList.remove("sent"); }, 620);
  }, { once: true });
}
