# Decision 001: Browser-only application

## Context

Moth Collection is a course project for managing a collection of moths. The project requirements specify that the application must run in the browser. A backend and database are not part of the technologies taught in this course.

The application needs to let users manage moths and keep their collection available after refreshing the page.

## Decision

The application runs entirely in the browser using HTML, CSS and JavaScript.

Moth collection data is stored in the browser using `localStorage`. This allows the application to save and retrieve data without a backend or database.

## Why this decision?

- follows the technical requirements of the course.
- it makes the application useable on different device through the url.
- `localStorage` provides a way to persist collection data between page refreshes without using a database.

## Consequences

There are some limitations to this approach:

- Users can inspect and modify the JavaScript code running in their browser.
- Users can change client-side validation and other checks.
- Collection data is stored only in the user's own browser.
- Data is not automatically synchronised between devices.
- Clearing browser data can remove the saved collection.
- user can only use the application if they have internet connection.

## What would change in a real application?

In a real application, some responsibilities would normally move to a backend:

- **Data storage:** Moth collections would be stored in a central database.
- **Validation:** Important validation would also happen on the server so users cannot bypass it by changing browser code.
- **Data management:** Creating, editing and deleting moths would be handled through backend endpoints.
- **Security:** Access control and protection of user data would be handled on the server.

The browser would still handle the user interface and display the collection, but the backend would manage and protect the data.