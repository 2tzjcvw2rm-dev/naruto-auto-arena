# Canon technique and recording checklist

The main arena uses the same cast slots and damage rules as before. The game
shows the Russian name from the registry in the profile and battle feed.
Romaji and Japanese labels are metadata for future recording, not a claim that
a particular actor recording exists or may be redistributed. No audio is added
and the existing local recording import remains compatible.

| Fighter | 1 | 2 | Ultimate |
| --- | --- | --- | --- |
| Naruto | Shadow Clone Jutsu | Rasengan | Wind Style: Rasenshuriken |
| Sasuke | Fire Style: Great Fireball | Chidori | Kirin |
| Kakashi | Raikiri (existing double-strike game choreography) | Water Style: Water Dragon | Kamui |
| Itachi | Fire Style: Great Fireball | Crow Clone | Susanoo: Sword of Totsuka |
| Pain | Universal Pull | Almighty Push | Planetary Devastation |
| Madara | Uchiha Return (gunbai catches chakra and sends back the wind, in an existing game combo) | Tengai Shinsei | Perfect Susanoo |
| Konan | Dance of the Shikigami: paper spear (game variant) | Dance of the Shikigami: paper restraint (game variant) | **Protected; unchanged and excluded from the new cue** |
| Sakura, Hinata, Obito | Separate Work implementation; not yet integrated. | | |

References: [official anime recap for Shadow Clones, Fireball and Rasengan](https://naruto-official.com/en/news/01_1296),
[official anime recap for Rasenshuriken and Kirin](https://naruto-official.com/en/news/01_1316),
[official anime recap for Almighty Push and Planetary Devastation](https://naruto-official.com/en/news/01_1321),
[Kakashi and Kamui](https://naruto-official.com/en/news/01_1904),
[Itachi's official character retrospective](https://naruto-official.com/en/news/01_1814),
[Madara's official character retrospective](https://naruto-official.com/en/news/01_1663),
and [Konan's paper attack against Jiraiya, official episode](https://www.youtube.com/watch?v=pky_DrMRkz0).
The use of a named base technique does not make the exact multi-hit,
damage, or support choreography identical to the anime.

The `arena:technique-cast` event contains a stable performer/technique ID
(such as `sasuke/gokakyu`) and its existing local clip filename
(`sasuke-0.mp3`). Nothing listens to this event to play new audio.
Only separately authorized recordings should be distributed.
