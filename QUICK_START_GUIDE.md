# Mindrafta - Quick Start Guide

Get your development environment up and running in 5 minutes!

## Prerequisites

Before you begin, ensure you have:
- **Node.js** >= 14.0.0 ([Download](https://nodejs.org/))
- **MongoDB** (Local or [Atlas](https://www.mongodb.com/cloud/atlas))
- **Git** ([Download](https://git-scm.com/))

**Optional but Recommended:**
- Redis (for caching)
- OpenAI API key (for AI features)
- Google Gemini API key (for AI features)

---

## 5-Minute Setup

### Step 1: Clone & Install

```bash
# Clone the repository
git clone <your-repo-url>
cd mindrafta

# Install backend dependencies
cd mindrafta-backend
npm install

# Install frontend dependencies
cd ../mindrafta-frontend
npm install
```

### Step 2: Configure Backend

```bash
cd mindrafta-backend

# Create environment file
cp .env.example .env

# Edit .env with your editor
nano .env  # or vim .env, or code .env
```

**Minimum Required Configuration:**
```bash
# .env file
PORT=5001
MONGO_URI=mongodb://localhost:27017/mindrafta
JWT_SECRET=your_very_strong_secret_key_at_least_32_characters_long
NODE_ENV=development
```

**Full Configuration (Recommended):**
```bash
# Add these for full functionality
YOUR_GEMINI_API_KEY=your_gemini_key_here
YOUR_OPENAI_API_KEY=your_openai_key_here
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

### Step 3: Configure Frontend

```bash
cd ../mindrafta-frontend

# Create environment file
cp .env.example .env

# Edit .env
nano .env
```

**Configuration:**
```bash
# .env file
REACT_APP_API_URL=http://localhost:5001/api
```

### Step 4: Start Development Servers

**Terminal 1 - Backend:**
```bash
cd mindrafta-backend

# Create necessary directories
npm run setup

# Start backend server
npm run dev

# You should see:
# ✅ MongoDB Connected: localhost
# 🚀 Mindrafta AI Learning Co-Pilot Backend Started
# Server running on http://localhost:5001
```

**Terminal 2 - Frontend:**
```bash
cd mindrafta-frontend

# Start frontend dev server
npm start

# Browser should open automatically at http://localhost:3000
```

### Step 5: Verify Setup

1. **Backend Health Check:**
   ```bash
   curl http://localhost:5001/api
   ```
   Should return: `{ status: "active", version: "2.1.0", ... }`

2. **Frontend:**
   - Open http://localhost:3000 in your browser
   - You should see the Mindrafta homepage
   - Try creating an account

3. **Create Test Account:**
   ```bash
   curl -X POST http://localhost:5001/api/auth/signup \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Test User",
       "email": "test@example.com",
       "password": "test123",
       "course": "Computer Science"
     }'
   ```

---

## Common Issues & Solutions

### Issue: MongoDB Connection Failed

**Error:** `MongooseServerSelectionError: connect ECONNREFUSED`

**Solutions:**
1. **Using Local MongoDB?**
   ```bash
   # Start MongoDB service
   # macOS:
   brew services start mongodb-community

   # Linux:
   sudo systemctl start mongod

   # Windows:
   net start MongoDB
   ```

2. **Using MongoDB Atlas?**
   - Verify connection string in `.env`
   - Check IP whitelist in Atlas (add 0.0.0.0/0 for development)
   - Ensure username/password are correct

### Issue: Port Already in Use

**Error:** `EADDRINUSE: address already in use :::5001`

**Solution:**
```bash
# Find process using port 5001
lsof -i :5001

# Kill the process
kill -9 <PID>

# Or use different port in .env
PORT=5002
```

### Issue: CORS Errors

**Error:** `Access blocked by CORS policy`

**Solution:**
- Ensure `FRONTEND_URLS=http://localhost:3000` in backend `.env`
- Restart backend server after changing `.env`
- Check frontend is running on `http://localhost:3000`

### Issue: JWT Secret Error

**Error:** `JWT_SECRET is required`

**Solution:**
```bash
# Generate strong secret
openssl rand -base64 32

# Add to .env
JWT_SECRET=generated_secret_here
```

### Issue: Missing API Keys

**Warning:** `YOUR_GEMINI_API_KEY not set - using mock mode`

**Solution:**
- For development: Mock mode is fine (AI features will use dummy data)
- For production: Get API keys from:
  - [Google Gemini](https://makersuite.google.com/app/apikey)
  - [OpenAI](https://platform.openai.com/api-keys)

---

## Development Workflow

### Running Tests

**Backend:**
```bash
cd mindrafta-backend
npm test
```

**Frontend:**
```bash
cd mindrafta-frontend
npm test
```

### Database Management

**View MongoDB Data:**
```bash
# Using MongoDB Compass (GUI)
# Download: https://www.mongodb.com/products/compass
# Connect to: mongodb://localhost:27017/mindrafta

# Using mongosh (CLI)
mongosh mongodb://localhost:27017/mindrafta
```

**Reset Database:**
```bash
# Clear all data (caution!)
mongosh mongodb://localhost:27017/mindrafta --eval "db.dropDatabase()"
```

### Hot Reload & Auto-Restart

- **Backend:** Uses `nodemon` - saves automatically restart server
- **Frontend:** Uses `react-scripts` - saves automatically refresh browser

### Building for Production

**Frontend:**
```bash
cd mindrafta-frontend
npm run build
# Output: build/ directory (ready to deploy)
```

**Backend:**
```bash
cd mindrafta-backend
npm start  # Production mode (no auto-restart)
```

---

## Key Features to Test

### 1. Authentication
- Sign up new account
- Login with credentials
- Access protected routes

### 2. Note Upload
- Upload PDF document
- View extracted text
- Process with AI

### 3. AI Studio
- Ask AI a question
- Get dual-format response (Analytical + Pedagogical)

### 4. Flashcards
- Generate flashcards from notes
- Review cards
- Test spaced repetition

### 5. Gamification
- Check streak counter
- Earn XP from activities
- View dashboard stats

---

## Next Steps

1. **Read Full Documentation:** `project_documentation.md` (45-60 pages)
2. **Explore Code:** Start with `server.js` and `App.tsx`
3. **Run Tests:** Ensure critical features work
4. **Deploy:** Follow deployment guide in documentation

---

## Getting Help

- **Documentation:** See `project_documentation.md`
- **Issues:** Check GitHub Issues
- **Environment:** Review `.env.example` files
- **Logs:** Check backend console and browser DevTools

---

## Summary Checklist

- [ ] Node.js and MongoDB installed
- [ ] Repository cloned
- [ ] Backend dependencies installed (`npm install`)
- [ ] Frontend dependencies installed (`npm install`)
- [ ] Backend `.env` configured (minimum: MONGO_URI, JWT_SECRET)
- [ ] Frontend `.env` configured (REACT_APP_API_URL)
- [ ] Backend running on port 5001
- [ ] Frontend running on port 3000
- [ ] Health check successful
- [ ] Can create account and login
- [ ] Ready to develop! 🚀

---

**Need More Help?**

Check the comprehensive documentation in `project_documentation.md` for detailed setup instructions, API reference, architecture details, and troubleshooting guides.

**Welcome to Mindrafta! Happy coding! 🎓✨**
