# TASKFLOW – Smart Personal Task Manager

## 1. Project Name
**TASKFLOW – Interactive To-Do List with LocalStorage**

## 2. Project Description
TASKFLOW is a modern, lightweight personal task management web application built with HTML5, CSS3, and Vanilla JavaScript (ES6+). Designed as a clean SaaS-style productivity dashboard, it enables users to capture, organize, edit, complete, filter, and persist daily tasks directly in the browser without requiring a backend server or external database.

## 3. Project Objective
This project was developed for **InternCircle Full Stack Web Development – Project 02**. Its primary goal is to demonstrate core frontend engineering principles:
- Dynamic DOM manipulation using safe APIs (`document.createElement`, `textContent`, `append`, `dataset`)
- Event handling and event delegation on dynamic lists
- Single-source-of-truth state management in JavaScript
- Client-side persistence using the Web Storage API (`localStorage`) with `JSON.stringify()` and `JSON.parse()`
- Responsive, accessible UI design with Light and Dark themes

## 4. Technologies Used
- **HTML5**: Semantic landmarks (`<aside>`, `<main>`, `<section>`, `<header>`), accessible forms, ARIA attributes
- **CSS3**: CSS Custom Properties (design tokens), Flexbox, CSS Grid, responsive media queries, Light/Dark themes
- **JavaScript (ES6+)**: Modular functions, event delegation, `Intl.DateTimeFormat`, `try/catch` error handling
- **Browser APIs**: `window.localStorage`, DOM API

## 5. Features
- **Add Tasks**: Create tasks via the Add button or `Enter` key with automatic whitespace trimming and empty-input validation.
- **Complete & Undo Tasks**: Toggle completion state with line-through styling, instant statistics recalculation, and progress bar updates.
- **Inline Editing**: Edit any existing task inline with `Enter` to save, `Escape` to cancel, and empty-text rejection.
- **Delete & Clear Completed**: Delete individual tasks (with an instant **Undo** toast or optional confirmation modal in Settings) and bulk-clear completed tasks.
- **Live Filtering**: Switch seamlessly between **All**, **Active**, and **Completed** views without mutating the underlying `tasks` array.
- **Real-Time Statistics & Progress**: Dynamic cards for Total, Completed, and Pending tasks alongside an animated completion progress bar and remaining-task counter.
- **Persistent LocalStorage**: Tasks, theme preference, and user settings survive page refreshes and browser restarts.
- **Corrupted Storage Protection**: Safe `try/catch` parsing prevents malformed LocalStorage data from breaking the app.
- **XSS-Safe Rendering**: All user-entered text is rendered via `textContent` rather than `innerHTML`.
- **Light & Dark Themes**: Consistent theming across the dashboard, persisted in `localStorage`.
- **Responsive & Accessible**: Adaptive sidebar drawer for mobile devices, keyboard navigation, and visible focus indicators.

## 6. Project Folder Structure
```text
TASKFLOW/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   └── app.js
│
├── assets/
│   └── icons/
│       └── logo.svg
│
└── README.md
```

## 7. Installation Instructions
1. Clone or download this repository to your local machine:
   ```bash
   git clone <your-repository-url>
   cd taskflow
   ```
2. No `npm install` or build step is required because TASKFLOW uses zero external dependencies.

## 8. How to Run Using Live Server
1. Open the project folder in **Visual Studio Code**.
2. Install the **Live Server** extension (by Ritwick Dey) from the VS Code Extensions Marketplace if not already installed.
3. Open `index.html`.
4. Click **Go Live** in the bottom-right VS Code status bar (or right-click `index.html` and select **Open with Live Server**).
5. Your browser will open at `http://127.0.0.1:5500` (or the configured port).

## 9. How TASKFLOW Saves and Loads Tasks with LocalStorage
Browser `localStorage` only stores string key-value pairs, so JavaScript arrays and objects must be serialized before saving and parsed when loading:

- **Saving (`save()`)**: Whenever `tasks` changes (adding, toggling, editing, deleting, or clearing completed tasks), `save()` converts the `tasks` array into a JSON string using `JSON.stringify(tasks)` and writes it to `localStorage.setItem("taskflow_tasks", ...)`.
- **Loading (`load()`)**: On startup inside `initializeApp()`, `load()` reads `localStorage.getItem("taskflow_tasks")`. Inside a `try/catch` block, it parses the string with `JSON.parse()` and validates that the result is an array of valid task objects (`id`, `text`, `done`, `createdAt`). If storage is empty, unavailable, or contains corrupted JSON, `load()` safely falls back to an empty array `[]` so the application displays a clean empty state without crashing.
- **State-Driven Rendering (`render()`)**: The `tasks` array remains the single source of truth. Every change updates `tasks`, persists it via `save()`, and rebuilds the task list DOM safely from memory via `render()`.

## 10. Screenshots
Capture and add screenshots of the following views after running locally or deploying:
- **Desktop Dashboard (Light Mode)** – Greeting, statistics cards, progress bar, task input, and active task list
- **Desktop Dashboard (Dark Mode)** – Consistent dark surface tokens and contrast
- **Mobile Responsive View** – Collapsible navigation drawer and stacked task cards
- **Settings View** – Personalization, theme selector, delete confirmation toggle, and storage status

## 11. Deployment (GitHub & Netlify)
- **GitHub**: Push the root directory (`index.html`, `css/`, `js/`, `assets/`, `README.md`) to a GitHub repository.
- **Netlify**: Connect the GitHub repository to Netlify (or drag-and-drop the project folder in Netlify Drop). Leave the build command empty and set the publish directory to `.` (root), since `index.html` and all relative asset paths reside in the root.

## 12. Future Improvements
- Task priority levels (`Low`, `Medium`, `High`) and due dates
- Drag-and-drop task reordering
- Search bar and category tags
- JSON export and import backup from Settings
