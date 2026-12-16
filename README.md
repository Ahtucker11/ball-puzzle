# Ball Puzzle

Build a track for the orange ball, collect coins and reach the gold bag. Play five levels or start with an empty board in **Free build**.

Open [ball-puzzle.html](ball-puzzle.html) directly in a browser. It includes the whole game and works offline. The site root, [index.html](index.html), opens the same file. There is no build step.

## First run

1. Press **Play**, choose **Ramp** and tap the dotted triangle below the ball.
2. Press **Test**. Watch where the ball goes and try to collect more coins.
3. **Stop** returns to editing. Tap any piece to move, rotate or remove it. You can also drag a placed piece. **Cancel** puts it back. **Undo** reverses the last change, including Clear.

A spring launches the ball. A fan pushes it in the direction of the airflow. Conveyors move the ball along their arrows. Place portals in pairs to travel between them.

| Key | Action |
| --- | --- |
| Tab, Enter | Choose a button |
| Arrow keys, Enter | Aim on the board, then place or pick up a piece |
| R | Rotate the selected piece |
| Escape | Cancel a move, close a menu or pause a test |
| Delete or X | Remove the selected piece |
| Z | Undo the last edit |
| T | Test the track |
| P | Pause or resume |

## Progress

Finish a level for 100 points plus 10 per coin on that run. Stopping a test or hitting a hazard keeps the layout. Free build is for practice. The shop sells ball skins and upgrades using game points. Turn upgrades off to replay a track with the original physics.

Boards, points and purchases stay in the current browser when local storage is available. Older Ball Puzzle saves use the same key. Moving an offline file or switching browsers can start a separate save.

## Browser tests

With Node 22 and Google Chrome installed, run these commands from the repository.

```sh
npm install --no-save --no-package-lock playwright
node --test tests/play.cjs
```

The tests run against the local files in fresh browser contexts. They exercise the five levels, touch and keyboard controls, editing, pause, failed runs, saved progress and shop purchases.
