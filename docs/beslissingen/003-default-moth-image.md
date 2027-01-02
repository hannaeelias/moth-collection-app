# Decision 003: Default image for moths

## Context

Originally, the application required users to provide an image when adding a moth.

After considering the user experience, this requirement seemed unnecessarily restrictive. Users might want to add a moth to their collection without having an image ready at that moment.

## Decision

The application uses a default image when a user adds a moth without selecting an image.

Users can still upload their own image when creating or editing a moth, but providing one is optional.

## Why this decision?

- Users might not have an image available when adding a moth.
- It allows users to add moth information immediately.
- It makes the application more flexible and convenient.
- It avoids forcing users to find an image before they can use the collection.
- The default image ensures that moth cards still have an image displayed.

I considered the benefits for the user experience more important than requiring every moth to have an uploaded image.

## Alternatives considered

**Require users to upload an image**

Advantages:
- Every moth has its own uploaded image.
- There is no need for a default image.

Disadvantages:
- Users cannot add a moth if they don't have an image ready.
- It makes the creation process more restrictive.
- Users may have to delay adding information until they find an image.

**Use a default image when no image is uploaded**

Advantages:
- Users can add moths without having an image ready.
- The creation process is more flexible.
- Every moth card can display an image.

Disadvantages:
- Multiple moths without uploaded images will use the same default image.
- If the default image is missing, corrupted or cannot load, the application may display a broken image.

## Consequences

Users can now create moth entries without uploading an image.

The application uses the default image as a fallback, while still allowing users to provide their own images.

The default image must remain available at the expected file location. If it is removed or becomes inaccessible, the fallback functionality will no longer work correctly.