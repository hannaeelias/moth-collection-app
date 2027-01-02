# Moth Collection App — Specificatie

## 1. Goal
Moth Collection is a collection where users can keep track of moths they have collected information about.

## 2. Functionaliteiten

The app should allow users to:

- View their moth collection.
- pagination voor moth collection.
- Add a new moth.
- Edit information about an existing moth.
- Delete a moth from their collection.
- Mark a moth as a favourite.
- Search for moths by name.
- Sort moths by
    - Name: alphabetical order (A–Z) or (Z-A).
    - Date: newest first or oldest first.
    - Wingspan: smallest first to largest first.
    - favourite status (favourites first).
- View a facts panel that displays interesting moth facts. The displayed fact    changes when the page is refreshed.
- View the details of an individual moth. 
-  

## 3. Moth information

Each moth should have:

- Name
- Image
- Colour
- Wingspan
- Favourite status
- Date added (defaults to the current date and can be selected or edited)
- Notes

## 4. Rules

- A moth must have a name.
- A moth must have a colour.
- The wingspan must be a positive number.
- A moth can be marked as a favourite or not.
- Moths with the same name are allowed.
- Notes are optional.
- If no image is selected, a default image is used.
- The date added defaults to the current date and can be changed by the user.
- max 6 moth per pagina in collection.


## 5. Saving data

- The collection should be saved in the browser using localStorage.
- The collection should still be available after refreshing the page.
- Example moths should be shown when someone opens the app for the first time.

## 6. Error handling

- The user cannot add a moth without a name.
- The user cannot add a moth without a colour.
- The user cannot enter a negative or invalid wingspan.
- The app should show a clear message when information is missing or invalid.

## 7. Design

- The app will have a nature-inspired visual style with soft colours and edges.
- Moths will be displayed in individual cards.
- The collection should be easy to browse and manage.
- Buttons and forms have clear labels.
- The layout adapts to different screen sizes, including mobile phones and computers.
- The facts panel adds an educational element to the collection.