# Decision 002: Splitting JavaScript 

## Context

The Moth Collection application originally used one large JavaScript file (`script.js`) for most of its functionality.

As the application grew and more features were added, the file became increasingly large(600+ lines). This made it harder to navigate and find specific functions.

There was a risk that maintaining the application would become more difficult as the project continued to grow.

## Decision

The JavaScript code was split into multiple smaller files, with each file responsible for a specific part of the application.

For example:
- `moth-collection.js`: Collection functionality.
- `moth-details.js`: Individual moth details and related actions.
- `moth-form.js`: Creating and editing moths.
- `moth-data.js` and `moth-logic.js`: Shared data handling and business logic.

## Why this decision?

- Smaller files are easier to read and navigate.
- Related functionality is grouped together.
- It is easier to find and work on specific parts of the application.
- It makes the project easier to maintain as more features are added.
- Splitting the code early helps prevent one file from becoming unnecessarily large.

The main reason for this decision was that the original script was already growing. I wanted to improve the structure before it became a bigger maintenance problem.

## Alternatives considered

**Keep everything in one JavaScript file**

Advantages:
- All functionality is in one place.
- It is easier to follow connections without navigating between files.
- There is less need for imports between files.

Disadvantages:
- The file becomes increasingly large as the project grows.
- Finding specific functions becomes more difficult.
- It becomes harder to maintain and navigate.

**Split the code into multiple JavaScript files**

Advantages:
- Smaller and more readable files.
- Related functionality can be grouped together.
- Easier to maintain and extend.

Disadvantages:
- Investigating bugs can require following code across multiple files.
- Files may need to import functionality from several other modules.
- Connections and dependencies between scripts can become harder to manage.
- Splitting code too much can make the structure unnecessarily complicated.

## Consequences

The application is now organised into smaller JavaScript modules.

This makes the code easier to navigate and maintain, but it also means that changes sometimes require understanding how multiple modules work together.

The goal is to keep a reasonable balance: files should have clear responsibilities without splitting the code into too many small modules.