# Social Activity Feed - Backend Assignment

A robust social media backend system with a fully functional frontend interface. Built for the **Inkle Backend Intern Assignment**, featuring a comprehensive activity feed, role-based access control (RBAC), and content moderation tools.

---

## 📋 Project Overview
This system allows users to create profiles, post updates with images, and interact with others via likes and follows. The core feature is the **Activity Wall**, which aggregates actions (posts, likes, follows) into a chronological feed.

The system includes a strict **Blocking Logic** where blocked users and their activities are completely invisible to the blocker. It also features an **Admin/Owner Dashboard** for moderation.

### Key Features
* **User Authentication:** Secure Signup/Login with JWT (JSON Web Tokens).
* **Activity Wall:** Real-time aggregation of Posts, Likes, and Follows.
* **Media Support:** Image uploads handled via Cloudinary.
* **Blocking System:** "Thought-through" privacy logic—blocking a user removes their posts, likes, and follow notifications from your view instantly.
* **Role-Based Access Control (RBAC):**
    * **USER:** Can post, like, follow, and block.
    * **ADMIN:** Can delete any post and delete users (spam cleanup).
    * **OWNER:** "God Mode" - Can promote/demote admins and delete anyone.
* **Search:** Backend-optimized search to find users and view their specific posts.
* **Persistence:** "Following" status and buttons persist across sessions using efficient local caching.

---

## 🛠️ Tech Stack
* **Backend:** Java 21, Spring Boot 3.3.2
* **Database:** PostgreSQL (Production), H2 (Test)
* **Security:** Spring Security, JWT
* **Storage:** Cloudinary (Image Hosting)
* **Frontend:** Vanilla JavaScript, HTML5, CSS3 (Custom Responsive Design)
* **Deployment:** Docker, Render

---

## ⚙️ Configuration & Environment Variables
The application requires specific environment variables to run. You can set these in `application.properties` for local development or in your Cloud Dashboard for production.

| Variable | Description |
| :--- | :--- |
| `DB_URL` | JDBC URL for PostgreSQL |
| `DB_USERNAME` | Database Username |
| `DB_PASSWORD` | Database Password |
| `CLOUDINARY_API_KEY` | Cloudinary API Key |
| `JWT_SECRET` | Secret key for signing tokens (256-bit) |
| `JWT_EXPIRATION` | Token expiration time in ms (e.g., 86400000) |

---

## 🏃‍♂️ How to Run Locally

### Prerequisites
* Java 21
* Maven
* PostgreSQL (or configure H2)

### Steps
1.  **Clone the repository**
    ```bash
    git clone https://github.com/SonarAkash/social-activity-feed
    cd social-activity-feed
    ```

2.  **Configure Database**
    Update `src/main/resources/application.properties` with your local PostgreSQL credentials or environment variables.

3.  **Build the Project**
    ```bash
    mvn clean install
    ```

4.  **Run the Application**
    ```bash
    mvn spring-boot:run
    ```
    The app will start at `http://localhost:8080`.

---

## 🐳 Docker Support
The project includes a `Dockerfile` for containerized deployment.

1.  **Build the Image**
    ```bash
    docker build -t social-feed-app .
    ```

2.  **Run the Container**
    ```bash
    docker run -p 8080:8080 --env-file .env social-feed-app
    ```

---

## 🔌 API Documentation (Postman)
The API is fully documented with a Postman Collection, including example requests for Auth, Feed, Actions, and Admin Management.

**[Download Postman Collection JSON](./Inkle_Assignment.postman_collection.json)**

### Core Endpoints

**Authentication**
* `POST /auth/signup` - Register (supports image upload)
* `POST /auth/login` - Login & receive JWT

**Feed & Posts**
* `GET /api/feed` - Get the global activity wall (filtered by blocks)
* `POST /api/post` - Create a new post
* `GET /api/post/{id}` - View a single post details

**Actions**
* `POST /api/follow/{id}` - Follow a user
* `POST /api/like/{postId}` - Like a post
* `POST /api/block/{id}` - Block a user (hides them from feed)
* `GET /api/search?q={name}` - Search for users

**Admin/Owner**
* `GET /api/admin/users` - List all users
* `DELETE /api/admin/delete-user/{id}` - Delete user & their data
* `DELETE /api/admin/delete-post/{id}` - Delete specific post
* `PUT /api/admin/promote/{id}` - Promote User to Admin (Owner only)

---

## 🛡️ Security & Design Decisions
1.  **Data Integrity:** When a user is deleted, a transactional rollback ensures all their Likes, Posts, and Activity Logs are wiped to prevent database corruption.
2.  **Frontend Caching:** To minimize API calls, the "Who I Follow" list is sent once upon login and cached locally, ensuring the UI remains snappy.
3.  **Input Validation:** File uploads are capped at 10MB with graceful error handling.

---

**Submitted by:** Akash Uddhav Sonar