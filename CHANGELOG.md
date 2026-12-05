# Changelog

## 0.1.0

Initial release.

- Seeded deterministic maze generation (recursive backtracker)
- Temperature grid with frost / cool / warm / hot zones
- Heat sources and drains that change the map every tick
- Heat-aware pathfinding (Dijkstra over heat cost)
- Player movement with frost blocking and warm-tile opening
- Level progression with increasing cold and limited heat budget
- Scoring from heat efficiency, time, and frost exposure
- Keyboard and touch controls with reduced-motion and high-contrast support
- Local save/restore and seeded replay of runs
- Pure, DOM-free core (`src/core`) separate from the canvas UI
