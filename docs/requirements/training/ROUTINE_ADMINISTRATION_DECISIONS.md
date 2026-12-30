# Wellkin — Routine administration decisions (#297)

Part of the [Routines requirements](ROUTINE_REQUIREMENTS.md).

How administrators maintain system routines and groups of routines. They refine R-1, R-9 and R-11 for administration; what users see is in [Routine browse decisions](ROUTINE_BROWSE_DECISIONS.md).

## Where

* The Training catalogue gains two tabs after Exercises: **Routines** and **Groups of routines**. Users get no groups tab: groups show in their routine catalogue, as designed in #296.
* Groups are edited on their own tab, not in the routine editor, because a group's name, description and order belong to no single routine.

## System routines

* Administrators use the same browse, detail and editor screens as users, over Wellkin's routines, as the Exercises tab does (ADR 0012). There are no favourites, personal tags or equipment fit. Edit, Retire and Restore, "Show retired routines" and "Includes a retired exercise" are offered.
* A system routine uses system exercises only. The editor offers no others, and the server refuses them.
* **Not ready:** a system routine that isn't ready (R-10) is hidden from users' catalogue and groups, and marked "Not ready" in administration. This follows from readiness; nothing is stored, and there is no draft or publishing state. If a routine users already have becomes not ready, a favourite or direct link still opens it.

## Dependencies

* **An exercise's page** in the Training catalogue has a lasting "Used in routines" list: the active system routines that use it, each linking to its administration page. It marks a routine whose adopted meaning differs from the exercise's current one (ADR 0015). There is no filter for changed exercises, and saving an exercise asks nothing extra.
* **Retiring a system exercise** lists the same routines in its confirmation (#294).
* **Retiring a system routine** lists its groups in the confirmation, each linked, and says which would have nothing left to show users. It never blocks, and never edits or retires a group.
* **A routine's page** in the Training catalogue lists the groups it is in, each linked.
* Nothing about private routines is shown, not even a count.

## Groups of routines

* A name is required; a description is optional.
* A group holds system routines only, each at most once, in the administrator's order.
* **Never empty:** a group needs at least one routine to be saved. Its last routine can't be removed; delete the group instead.
* A retired routine can't be added. One retired later keeps its place. If every routine in a group is retired or not ready, the group keeps them and is hidden from users until one can be shown again.
* Deleting a group asks first and leaves its routines alone. Groups have no retired state.
* Users see groups in alphabetical order. An order set by administrators waits until there are enough groups to need one.

## Starter routines and groups

* Starter routines and groups import like the baseline exercises: from code, insert-only on migrate, under permanent keys, so administrators' changes win.
* The starter group is modelled on how P90X is structured: several routines meant to be used together. Its routine names, wording and exercise sequences are Wellkin's own, its exercises are the Training catalogue's, and the P90X name doesn't appear in the app (#245). Its schedule isn't represented; that belongs to plans.
* A running interval routine and a hike, outside the group, cover pace, distance and a routine with no targets.
* The exact list, and any exercise missing from the catalogue, is settled when the work is sliced (#298).
