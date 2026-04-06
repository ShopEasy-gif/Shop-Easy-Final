# Shop Easy Docker Setup

This project uses:

- `backend`: Django API on `http://localhost:8000`
- `frontend`: React app on `http://localhost:3000`

## 1. Install Docker Desktop on Windows

1. Download Docker Desktop for Windows.
2. Install it.
3. Open Docker Desktop and wait until it says Docker is running.

## 2. Move the project to your Windows laptop

Copy the full project folder to your Windows machine.

Example folder:

```text
Shop-Easy-main
```

## 3. Open the project in terminal

Use PowerShell or Command Prompt and move into the project root:

```powershell
cd path\to\Shop-Easy-main
```

## 4. Create the environment file

Copy the example env file:

```powershell
copy .env.example .env
```

If you are not using Google login yet, you can leave `GOOGLE_CLIENT_ID` empty.

If you want Google login, open `.env` and set:

```env
GOOGLE_CLIENT_ID=your_google_client_id_here
```

## 5. Build and start the containers

Run:

```powershell
docker compose up --build
```

The first build may take a few minutes.

## 6. Open the app

- Frontend: `http://localhost:3000`
- Backend API root: `http://localhost:8000`
- Product API: `http://localhost:8000/api/products/`

## 7. Stop the containers

In the terminal where Docker is running, press:

```text
Ctrl + C
```

Then remove the stopped containers with:

```powershell
docker compose down
```

## 8. Start again later

When you want to run the app again:

```powershell
docker compose up
```

## 9. When you change dependencies

If you change:

- `ecommerce-backend/requirements.txt`
- `ecommerce-frontend/package.json`

rebuild with:

```powershell
docker compose up --build
```

## 10. Useful Docker commands

See running containers:

```powershell
docker ps
```

See logs:

```powershell
docker compose logs
```

See logs for one service:

```powershell
docker compose logs backend
docker compose logs frontend
```

Run Django commands inside the backend container:

```powershell
docker compose exec backend python manage.py createsuperuser
docker compose exec backend python manage.py test
```

Open a shell inside a container:

```powershell
docker compose exec backend sh
docker compose exec frontend sh
```

## 11. How this setup works

- The backend container installs Python dependencies and runs Django on port `8000`.
- The frontend container installs Node dependencies and runs React on port `3000`.
- Your source code is mounted into both containers, so code changes on your laptop are reflected inside Docker.
- The backend writes `db.sqlite3` inside `ecommerce-backend`, so your local database stays in your project folder.

## 12. Common beginner issues

### Port already in use

If port `3000` or `8000` is busy, stop the other app using that port and run:

```powershell
docker compose down
docker compose up --build
```

### Docker Desktop is not running

Start Docker Desktop first, then run:

```powershell
docker compose up --build
```

### Frontend opens but backend does not respond

Check logs:

```powershell
docker compose logs backend
```

### You changed code but do not see updates

Try:

```powershell
docker compose restart
```

If needed:

```powershell
docker compose up --build
```
