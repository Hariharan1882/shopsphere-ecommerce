# ShopSphere — Zero-Error Laptop Setup Guide

## Prerequisites
- **Java 21** (`java -version`)
- **Apache Maven 3.9+** (`mvn -version`)
- **Node.js 18+** & **npm** (`node -v && npm -v`)

## Option A — One-Click Launch (Recommended)
1. Extract `ShopSphere_FullStack_Package.zip` so you have a single folder named `shopsphere`.
2. Open that `shopsphere` folder in **Antigravity / VS Code**.
3. Run the launcher for your OS:
   - **Windows:** Double-click **`start-all.bat`** (or run `.\start-all.bat` in terminal).
   - **macOS / Linux:** Run `./start-all.sh` in terminal.

Both backend and frontend connect automatically to the pre-configured **NeonDB PostgreSQL (`shopsphere` schema)** via `.env`.

## Option B — Manual Two-Terminal Launch
### Terminal 1 (Backend — Spring Boot + NeonDB)
```bash
cd shopsphere/backend
mvn spring-boot:run
```
Wait until you see `Started ShopSphereApplication` (`http://localhost:8080`).

*(No manual `export` needed — `application.yml` auto-loads `../.env`!)*

### Terminal 2 (Frontend — React + Vite)
```bash
cd shopsphere/frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

## Verify Everything Works
```bash
python3 tests/verify_api.py
```
- **Storefront:** `http://localhost:5173`
- **Admin Console:** `http://localhost:5173/admin`
- **Swagger API Docs:** `http://localhost:8080/swagger-ui.html`
- **Backend Health:** `http://localhost:8080/actuator/health`

## Important GitHub Safety Note
- `.env` is already listed in `.gitignore`, so it will **not** be committed if you push this folder to GitHub.
- Rotate your NeonDB password from the Neon console whenever sharing or publishing the repo publicly.
