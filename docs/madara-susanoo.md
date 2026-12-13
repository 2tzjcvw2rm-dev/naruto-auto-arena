# Madara abilities — 13 December 2026

The ultimate uses the original [credited GLB](../test-3d/MADARA_MODEL_CREDITS.md).

## Ability sequence

| Action | Duration | Impact | Behaviour |
| --- | --- | --- | --- |
| Gunbai / tornado | 3600 ms | 1008, 1332, 1692, 2700 ms | Three ordinary hits, run to midfield, two-handed fan swing, nine volumetric helical wind streams and orbiting debris sweep all living opponents, return home. |
| Skeletal Susanoo | 3400 ms | 2312 ms | One enclosing skeleton with twelve curved ribs, nine vertebrae, horned skull, eye sockets, jaw, teeth and two articulated sword arms. Replaces the three clones; retains 70% of the second-action damage per living opponent. |
| Perfect Susanoo | 5000 ms | 3318 ms | Chakra rises across the original meshes. Hips lead the sword arm and a pressure wave reaches the enemy center at impact. The ground fractures, debris falls and the shell dissolves. |

The ultimate uses a temporary camera for the close-up, low angle, swing
and aftermath. The normal camera continues tracking the formation. Slower
anticipation comes from pose timing, with no adjustment to combat time.
Dust and fragments use separate instanced draws. Sparks share one buffer.

The ultimate's existing total damage budget (3.1 × base attack before buffs and
critical modifiers) is distributed across the captured living enemy team, with
integer rounding. It is no longer applied immediately to one target. Both the
3D effect and the no-WebGL fallback deliver the callback at the impact time.

The shared battle clock controls animation, pause and ×1/×2/×3. Each effect owns
its impact guard and resources. Disposal clears the callback; Gunbai also
restores the actor's home position and yaw. The action queue remains blocked
until the effect completes. Other characters, equipment, formation
and save format are unchanged.

## Verification

- `tests/madara-combat.cjs`: actual GLB skin deformation, both entrypoints,
  three speeds, timed damage for all three actions, ultimate cancellation,
  finite transforms, return and effect cleanup.
- `tests/susanoo.cjs`: 100 legacy procedural mounts and exact GPU resource disposal.
- `tests/madara-profile.cjs`: 20 profile mounts, finite transforms and cleanup.
- `tests/madara-mobile.cjs`: mobile WebKit, real game and ten models,
  nine casts, five affected opponents, screenshots at technique windup,
  profile loading and no JavaScript errors.
- Existing formation, clock, third-turn ultimate, cinematics and Naruto,
  Sasuke, Itachi and Kakashi regression tests are retained.

GitHub Actions runs Linux and macOS WebKit separately. A successful Linux run
does not establish physical iPhone frame rate or replace the macOS result.
