# Task 1 Review Package

## Commits in this task
916b86b feat(android): add CallScreeningService native module

## Diff stat
 mobile/app.json                                    |   1 +
 mobile/modules/call-screening/android/build.gradle |  26 +++++
 .../AntiPepinsCallScreeningService.kt              | 102 ++++++++++++++++++
 .../callscreening/CallScreeningModule.kt           | 115 +++++++++++++++++++++
 .../callscreening/CallScreeningPreferences.kt      | 102 ++++++++++++++++++
 mobile/modules/call-screening/package.json         |  14 +++
 mobile/modules/call-screening/plugin/index.ts      |  59 +++++++++++
 mobile/modules/call-screening/plugin/package.json  |  15 +++
 mobile/modules/call-screening/plugin/tsconfig.json |   9 ++
 mobile/package-lock.json                           |  52 ++++++----
 mobile/package.json                                |   5 +-
 11 files changed, 477 insertions(+), 23 deletions(-)

## Full diff
```
git diff c344971..916b86b
```
