# Reference images are hard-deleted and keep no history

An exercise's reference images are deleted outright and keep no history, an exception to the persistence standards' soft deletion and trigger-written history (`docs/coding-standards/persistence.md`), decided in #240. Each image is a WebP and its thumbnail stored as `bytea` in Training's `exercise_image` table. A history snapshot holds the whole row, so history would keep every byte again on each change, about five times the storage. A soft-deleted image would keep its bytes too. Removing an image (`removeExerciseImage`, `removeSystemExerciseImage`) therefore deletes its row, and the table has no history trigger.

The exception is safe because an image carries no meaning a record depends on. Training's records keep their meaning through the exercise's definition (ADR 0013), not through its pictures. An image is never edited, only added or removed, so it has no versions to keep. A copied exercise gets its own copies of the images, so removing one at the source never takes it from the copy. Retiring an exercise keeps its images.

## Favourites and personal-tag links are hard-deleted too

Unmarking a favourite (`setFavourite`) and taking a personal tag off an exercise (`removePersonalTag`) delete their rows outright, with no `deleted_at`. Unlike images, both tables (`favourite`, `exercise_personal_tag`) keep their history trigger, so the delete is still recorded. A favourite is a toggle rather than a data point. A tag link isn't a first-class object, only the pairing of a tag and an exercise. Neither has an identity a record refers to, so a soft delete would keep nothing anyone reads. The tag itself (`personal_tag`) isn't deleted.

## Considered Options

- **Soft-delete with history, as the standards default to**: rejected. It keeps every removed image's bytes forever and multiplies storage for no reader: nothing reads an image as of a time.
- **Soft-delete without history**: rejected. It keeps the bytes of every removed image, and a user who removes a picture of themselves expects it gone.
- **Files outside the database**: rejected in #240 for transactional consistency and one backup. Revisit with object storage if Wellkin is hosted multi-tenant.

## Consequences

- A removed image can't be restored: the user adds it again.
- An image table must stay without a history trigger, and every image deletion goes through the one place that deletes an image row.
- A later record that needs an image's meaning over time (a form check pinned to a picture) reopens this decision.
