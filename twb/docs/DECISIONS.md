# What the owner decided

Their words in quotes, newest at the bottom. Where two lines disagree, the newer one wins.

1. **Kind of game.** "a sniping game playable in the browser. Think hyper realism and the original MW2"; "in a MW2 type setting. It needs to have an amazing storyline and strong characters"; "set in snowy mountains". Inspiration for the quality: a small browser sniping game called Thin Air, and the owner's own game Lampblack. Learn from them, copy nothing.
2. **Story.** The first story was "very random". So: "You should be alone and the flag indicates the wind. Your target is limping that's how you identify him. A narrator voice explains who he is and why he's the target"; "The narrator is a woman and she's your boss. Think Hitman"; "She knows him".
3. **Storyboard first.** "Start by using Nano Banana to generate a storyboard"; "You will use it as reference for the models and game". It is in `ref/`.
4. **Close things first.** "start with the hands and weapon models and animations. Anything you see from up close needs to be extra superb because it's more obvious if you mess it up".
5. **The opening.** "Make the main character smoke and then set up the sniper while his boss speaks to him on the radio during the opening scene. It should looks super realistic with amazing animation and storytelling".
6. **Scope.** "No flashback just her on the radio. And only sniping for now, no up close yet". (An early wish was a part with a silenced pistol and bare hands. It may come back; do not build it unasked.)
7. **Judging.** "Have workers judge your work on photo realism, accuracy against the reference images, and how easy it is to understand the story and what to do. Pass rate is 8".
8. **Every frame must make sense.** "check the intro frame by frame because there's lot of stuff that doesn't make sense". In detail: the limp "looks almost like a zombie, not like a solider who just has a limp"; the count at the end must be tied to something you see in the cable car; the flag must be in view when Ruth speaks about it; when you say that somebody is on the roof, you look at him through the scope; "the game often crashes and doesn't run at 30fps+".
9. **Wind.** "Everything should react better to the wind. AAA super impressive hyper realistic wind reactions from objects".
10. **Shooting.** "review the sniping sounds and feel. Make it super realistic and satisfying. Review how Hitman and MW do sniping mechanics and sounds". Principles only: no sound, picture, number or name may be taken from them.
11. **Studio.** "Put all models on kvendrik.com/studio".
12. **Place.** "Put the game on Kvendrik.com/twb".
13. **No phones.** "on mobile you show a screen that you can only play on a big screen like /portals has too".
14. **Hand-over.** An llms text that documents "everything about how the game is built so that I can always have Codex pick it up".
15. **The Studio is the workplace.** "the point of the studio is really to be a space for us to work on all the pieces together that make up the game ... I can review them individually and then give you feedback on very specific individual things ... and the game is then really the product that comes out of all these parts." So every piece is in it: models, every movement of the men ("the model for Garrett, for example, doesn't just show Garrett, but you can also see him walk, and we can fine tune all of that"), "animations for shooting, for reloading that belong to the sniper, and other stuff", sounds and lines. They "match the game and aren't duplicates": a piece runs the game's own code or is made from the game's own file by a script, never by hand a second time.
16. **Extend the Studio, for all games.** "if the studio doesn't do things that you need it to do, prefer extending the studio's capabilities over implementing specific UI just for this game, because I want to be able to use anything you build for all games." And about the controls: "https://www.dialkit.dev/ see if this is useful": yes, the Tune panel is made with it.
17. **Take over where it makes sense.** "let the user take over to for example try shooting themselves instead of having it be a clip": done for every moment behind the scope, as a feature of the Studio for all games.
18. **The phone page lives.** "On /twb you see him smoking on mobile. Can we animate that? So that he slowly smokes and takes inhales ... It would be like he's waiting for you to open it on desktop": a film of 12 seconds that goes round without a seam, made from the opening itself by `tools/site/waiting/film.mjs`. Rules that came from looking at it, for the opening and the film alike:
   - "The bud isn't visible which it usually is when you smoke": the filter shows under the fingers while the hand rests.
   - "make sure you don't see the inside of his hand when he takes a puff because that's not where your eyesight is": one looks down on the index finger and the back of the hand.
   - "while he takes a puff you see the end of filter which is weird because you'd expect that to be in his mouth": during the puff the filter leaves the picture at the bottom; its end is never seen.
   - "Make sure the sound works also", "the audio doesn't loop properly": the page plays the sound itself (Web Audio), the film is silent. Never put the sound back into the film: a phone leaves a gap in it at every round.
19. **Ship.** "Ship updates as you have them ready": tested work goes live without asking each time.

## Agreed on the way

- The player's man has no name; Ruth says "you". Ruth and he speak; nobody else does.
- No hit markers, no score, no red flashes. What you hit is seen first and heard later.
- Subtitles are always on.
- Time slows only once: for the shot at Garrow.
- Real brands, logos and serial numbers appear nowhere.
