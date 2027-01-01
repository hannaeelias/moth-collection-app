# Bug report: Image preview does not update when editing a moth

## 1. Bug description

When editing an existing moth and selecting a different image, the old image stayed in the preview and the new image's filename appeared on top of it. The create form also did not immediately show a preview of the selected image.

This was a visual and behavioural bug; it did not produce an error message.

## 2. Error message

There was no error message.

## 3. Steps to reproduce

1. Open an existing moth's detail page.
2. Choose **Edit**.
3. Select a different image file.
4. Observe that the old image remains visible and the new filename appears on top.

## 4. Hypotheses

- The edit form was copied from the create form without accounting for how it would be used later, including the fact that it already displays an existing image.

## 5. Actual cause

The edit function had been copied from the create function without properly accounting for the existing image on an edit form. As a result, selecting a replacement image did not immediately replace the existing preview.

## 6. Solution

Image selection was corrected so the newly selected image immediately appears in the preview, replacing the existing image in edit mode. The create form was also improved to show an immediate preview after image selection.

## 7. Regression test

Automated regression tests cover selecting a new image in both create and edit modes. They verify that the preview immediately uses the selected image, has the expected alt text, and that the upload label is hidden. The tests are in [`tests/moth-logic.test.js`](../../tests/moth-logic.test.js).