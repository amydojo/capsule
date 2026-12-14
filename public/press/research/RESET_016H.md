# 016H — View reset continuity

User reported the Rail 1× control did not work. Source inspection found a conflicting right inset added by 016 while the original left inset remained; the absolutely positioned button could stretch across the specimen. Reset also relied on a synthesized click, which can be suppressed following touch manipulation. Removed the right inset and pinned the utility to a 48×44px upper-left target above the canvas/rail. Bound reset via the established primary pointer-down/keyboard helper. Camera reset remains yaw .24, pitch -.29, zoom 1; active material/release strokes are not interrupted. No manufacturing, finish, storage or renderer changes.

Qualification: syntax and isolated execution of actual home/toolButton handler passed for primary pointer, duplicate compatibility click, keyboard activation, and active-stroke guard. Physical iPhone retest pending. Protected preview only; production and earlier studies unchanged.
