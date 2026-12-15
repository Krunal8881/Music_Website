# Sound Stage — Implementation Plan

## Goal
Build a responsive MERN web application where independent musicians can share demos, discover collaborators, and organize recording and production projects.

## Stack
- Frontend: React.js with Vite
- Backend: Node.js and Express
- Database: MongoDB with Mongoose
- API: JSON REST endpoints
- Authentication: bcrypt password hashes and JWT in an HttpOnly cookie
- File uploads: Multer validation and Cloudinary storage
- Real-time messaging: Socket.io (step 8)

## Product scope
1. Create a polished landing page and application shell with navigation, search, and responsive layouts.
2. Show a discoverable feed of music projects with audio players, genre tags, descriptions, and creator information.
3. Add project creation and editing with demo audio upload, genre selection, and collaborator needs.
4. Support searching and filtering projects by genre and collaboration role.
5. Add project invites and comments, plus private messaging between musicians.
6. Persist users, projects, comments, invites, and messages in MongoDB.
7. Provide clear setup instructions using environment variables.

## Implementation sequence
1. [x] Set up the client/server folder structure, development scripts, and base UI.
2. [x] Define the MongoDB models and their validation/indexes.
3. [x] Add registration, login, logout, JWT sessions, and protected client routes.
4. [x] Implement demo upload, Cloudinary storage, and genre tags.
5. [x] Implement collaborator search and pagination.
6. [x] Implement projects, invites, and member management.
7. [x] Implement demo comments and ownership checks.
8. [x] Implement private messaging with Socket.io and message history.
9. [x] Polish the responsive UI and document final setup/verification.

## Initial data model
- User: display name, email, password hash, avatar, bio, genres, and instruments/roles.
- Project: title, description, creator, audio URL, genres, collaboration needs, and timestamps.
- Comment: demo, author, body, and timestamp.
- Invite: project, sender, recipient, message, status, and timestamp.
- Message: sender, recipient, body, read status, and timestamp.

## Security and reliability
- Keep credentials in environment variables; never commit secrets.
- Hash passwords and validate request data on the server.
- Restrict audio uploads by size and accepted audio MIME types.
- Use consistent API error responses and handle unavailable database connections explicitly.
