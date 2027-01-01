# Bug report: Moth fact fails to load when started with F5

## 1. Bug description

The Moth Collection homepage did not display a moth fact when the app was started in VS Code debug mode with F5 without first starting a local web server.

## 2. Error message

```text
Unable to load a moth fact. No moth facts were found.
```

## 3. Steps to reproduce

1. Do not start a local web server.
2. Start the app with F5 in VS Code.
3. The browser opens the page using a `file://` URL.
4. Observe that the fact does not load and the error message appears.

## 4. Hypotheses

- The facts file might be empty or not in the expected format.
- The script might be using an incorrect path to `facts-moth.txt`.
- The browser might be preventing the page from accessing the local text file.

## 5. Actual cause

Starting with F5 opened the page as a local `file://` URL. The browser blocks the script from fetching the adjacent `facts-moth.txt` file in that context, so the script could not retrieve the facts.

## 6. Solution

The app must be served over localhost instead of opened directly as a file. The startup instructions in [README.md](../../README.md) were updated to start a local server and open the homepage through its localhost URL.

## 7. Regression test

Tests in [moth-logic.test.js](../../tests/moth-logic.test.js) verify that a successfully fetched fact is displayed and that a failed fetch from a `file://` page displays guidance to use a local server. The guidance was temporarily removed to simulate the regression; the test failed as expected, then the guidance was restored.