# Wellkin — Changed exercises in the routine editor (#348)

Part of the [Routine editor decisions](ROUTINE_EDITOR_DECISIONS.md): what the editor does when an exercise in a routine is retired, changed or removed.

* **Replace** opens the library, which says "Replacing #1 - Squat" and closes once an exercise is chosen. When targets would go, a dialog lists them first; otherwise it is done at once.
* **A removed exercise** offers Replace too. It counts as a required detail missing, but the routine can be saved.
* **A pace** goes with the distance it is recorded with.
* **Duplicating** a step or a series copies its targets and what each exercise meant when the original adopted it (ADR 0015). A copy of a changed exercise waits for its own review, whatever becomes of the original before the save. A retired or removed exercise can be copied too, and stays marked: only adding one anew is refused. The save names the step copied from, and the server reads the meaning from that step as saved.
* **Targets a replacement drops** are listed apart: those the new exercise doesn't record, and those it records another way.
* **Replace** and **Review changes** are named by those words alone; the exercise each is for is their description, as on "View all sets".
