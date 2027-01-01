# moth-collection-app

## about 
moth colleciton is a digital journal for collecting and managing information about different moths.

## Purpose
The purpose of this project is to create a simple and visually appealing way to keep track of moths.

this app is intended for people who enjoy moths and want to keep track of their personal collection.

## AI-gebruik
GitHub Copilot in VS Code is used as a programming assistant.
- Explaining programming concepts and project structure.
- Reviewing code and helping debug errors.
- Assisting with app features, user-interface updates, and automated tests.
- Helping write and update project documentation.

All additions and changes are checked and tested by me

## Technologies
-HTML
-CSS
-JavaScript

## Starting the app

The app loads moth facts from `pages/facts-moth.txt`, so run it through a local web server rather than opening `pages/index.html` directly as a `file://` page.

1. Open a terminal in the project folder.
2. Start a local server:

   ```powershell
   py -m http.server 8000
   ```

   If `py` is not available, use `python -m http.server 8000`.
3. Open [http://localhost:8000/pages/index.html](http://localhost:8000/pages/index.html) in your browser.

Keep the terminal running while using the app.

## Testing

The project uses Node.js's built-in test runner to automatically test the moth business logic.

To run all automated tests, open a terminal in the project folder and run:

node --test tests\moth-logic.test.js.