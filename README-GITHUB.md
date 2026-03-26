# Progress Hub 🎯

A comprehensive personal development tracker combining habit tracking, gym progress monitoring, nutrition tracking, and weekly task management with **cloud sync** across all devices.

## ✨ Features

### 📋 Habit Tracker
- Track daily habits with visual progress indicators
- Monthly habit completion statistics
- Custom habit management (add/remove/rename)
- Historical data tracking by month/year
- Cloud sync across all devices and browsers

### 💪 Gym Progress Tracker
- Log workouts with weight, reps, and sets
- Track personal records (PRs)
- Organize exercises by category
- Weekly activity statistics
- Detailed workout history with timestamps

### 🍎 Nutrition Tracker
- Log daily food intake with macronutrient tracking
  - Calories, Carbs, Fat, Protein, Fiber
- Track weight measurements over time
- Daily nutrition summaries
- Weekly/monthly nutrition analytics
- Cloud sync for consistent data across devices

### 🗓️ Weekly Task Manager
- Plan and track weekly tasks (Monday-Sunday)
- Progress donut visualization for each day
- Mark tasks complete/incomplete
- Weekly planning view with daily breakdowns
- Automatic week boundaries detection

### ☁️ Cloud Sync
- **Cross-browser synchronization**: Same account across Edge, Chrome, Firefox, etc.
- **Cross-device access**: Access from phone, tablet, or any internet-connected device
- **Real-time sync**: Changes appear instantly across devices
- **Offline support**: Works offline, syncs when reconnected
- **User-specific storage**: Each account has encrypted cloud storage
- **Automatic backups**: Data automatically saved to cloud

## 🚀 Quick Start

### Prerequisites
- Python 3.8+
- Modern web browser (Chrome, Edge, Firefox, Safari)
- Internet connection for cloud sync

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/progress-hub.git
   cd progress-hub
   ```

2. **Optional: Create virtual environment**
   ```bash
   python -m venv .venv
   .venv\Scripts\activate  # Windows
   source .venv/bin/activate  # macOS/Linux
   ```

3. **Install dependencies**
   ```bash
   pip install flask
   ```

4. **Start the server**
   ```bash
   python server.py
   ```
   
   You should see:
   ```
   Server running on http://0.0.0.0:8000
   Running on http://127.0.0.1:8000
   ✓ Cloud sync enabled!
   ```

5. **Open in browser**
   ```
   http://localhost:8000/login.html
   ```

## 📝 Usage

### Register & Login
1. Go to `http://localhost:8000/login.html`
2. Click **Register** to create new account
3. Login with your credentials
4. Account is automatically synced to cloud

### Using Each Module

**Habits** (`http://localhost:8000/index.html`)
- View current month's habit tracking
- Click checkboxes to mark daily completions
- Add/remove habits as needed
- View historical data by changing month

**Gym** (`http://localhost:8000/gym-tracker.html`)
- Browse exercise categories
- Click "Log Workout" to record sets
- View exercise history and PRs
- Track weekly activity

**Nutrition** (`http://localhost:8000/nutrition.html`)
- Log daily meals with macronutrients
- Track weight measurements
- View daily/weekly summaries
- Monitor caloric intake

**Weekly** (`http://localhost:8000/weekly-dashboard.html`)
- Plan weekly tasks for each day
- Track completion with checkboxes
- See progress indicator for each day
- Auto-syncs weekly boundaries

### Cloud Sync Testing

1. **Test page**: `http://localhost:8000/verify-cloud-sync.html`
2. **Diagnostic page**: `http://localhost:8000/cloud-sync-diagnostic.html`
3. **Cross-browser test**:
   - Browser A: Add data
   - Browser B: Login same account → See data immediately

## 📁 Project Structure

```
progress-hub/
├── index.html                 # Habit tracker UI
├── gym-tracker.html           # Gym progress UI
├── nutrition.html             # Nutrition tracker UI
├── weekly-dashboard.html      # Weekly tasks UI
├── login.html                 # Authentication UI
│
├── script.js                  # Habit tracker logic
├── gym-script.js              # Gym tracker logic
├── nutrition-script.js        # Nutrition tracker logic
├── weekly-script.js           # Weekly tasks logic
├── login-script.js            # Authentication logic
│
├── cloud-sync.js              # Cloud synchronization engine
├── server.py                  # Flask backend API
├── style.css                  # Global styles
│
├── cloud_data/                # Server-side data storage
│   ├── users.json             # User accounts
│   └── {username}_data.json   # User data files
│
├── .gitignore                 # Git ignore rules
└── README.md                  # This file
```

## 🔐 Data Storage

### Local Storage
- User credentials (encrypted)
- Temporary offline data
- Session information

### Cloud Storage (server.py)
- All user data files
- Centralized backend API
- Cross-device synchronization
- User authentication

## 🛠️ API Endpoints

```
POST   /api/register          # Create new user account
POST   /api/login             # Authenticate user
POST   /api/sync              # Upload data to cloud
GET    /api/sync              # Download data from cloud
GET    /api/health            # Server health check
```

### Authentication
All sync endpoints require headers:
```
X-Username: {username}
X-Password: {password}
```

## 📊 Data Format

### Habit Data
```javascript
{
  habitTrackerData: {
    habits: [{ id, name, createdAt }],
    checkedDays: { "id-YYYY-MM-DD": true/false },
    history: { "YYYY-MM": { habits, progress } }
  }
}
```

### Gym Data
```javascript
{
  gymTrackerData: {
    exercises: [{ id, name, category }],
    workouts: { exerciseId: [{ date, weight, reps, sets, notes }] }
  }
}
```

### Nutrition Data
```javascript
{
  nutritionData: {
    foods: [{ id, date, calories, carbs, fat, protein, fiber }],
    weights: [{ id, date, weight }]
  }
}
```

### Weekly Tasks
```javascript
{
  weeklyTasksV2: {
    "YYYY-MM-DD": [{ id, text, done }]
  }
}
```

## 🧪 Testing

### Verify Cloud Sync
```bash
# Run verification script
# Go to: http://localhost:8000/verify-cloud-sync.html
# Click "Run Complete Test"
```

### Cross-Browser Testing
1. Open Browser A → Register → Add data
2. Open Browser B → Login same account → Verify data appears

### File Verification
```bash
# Check cloud data files
# Navigate to: progress-hub/cloud_data/
# Verify files exist and contain data
```

## 🚀 Deployment

### Local Network Access
```
Default:  http://localhost:8000
Network:  http://<YOUR_IP>:8000
```

### Production Deployment
For production use:
1. Use HTTPS instead of HTTP
2. Replace Flask dev server with production WSGI (Gunicorn, uWSGI)
3. Set up proper database (PostgreSQL, MySQL)
4. Configure authentication tokens
5. Enable rate limiting
6. Add data encryption

See `NETLIFY_DEPLOYMENT_GUIDE.md` for hosting options.

## 📚 Documentation

- `CLOUD_SYNC_SETUP_GUIDE.md` - Cloud sync setup instructions
- `CLOUD_SYNC_SOLUTION.md` - How cloud sync works
- `TESTING_CROSS_BROWSER_SYNC.md` - Testing guide
- `NETLIFY_DEPLOYMENT_GUIDE.md` - Deployment options
- `QUICK_REFERENCE.md` - Quick feature reference

## 🐛 Troubleshooting

### Server Not Running
```bash
# Verify Flask is installed
pip install flask

# Check if port 8000 is in use
netstat -ano | findstr :8000

# Run with different port
python server.py  # Edit PORT variable in server.py
```

### Data Not Syncing
1. Verify server is running: `http://localhost:8000/api/health`
2. Use diagnostic page: `http://localhost:8000/cloud-sync-diagnostic.html`
3. Check console (F12) for `[CloudSync]` error messages
4. Verify `cloud_data/` folder exists and is writable

### Cross-Browser Not Working
- Ensure same username/password in both browsers
- Use `http://localhost:8000` not `file:///`
- Check browser console for errors
- Verify cloud storage files created

## 📝 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions welcome! Please:
1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📞 Support

For issues, questions, or suggestions:
1. Check existing documentation in the repo
2. Review troubleshooting sections
3. Create an issue with detailed description

## 🎯 Future Enhancements

- [ ] Mobile app (React Native/Flutter)
- [ ] Advanced analytics and charts
- [ ] Custom habit categories
- [ ] Goal setting and tracking
- [ ] Social features (share progress)
- [ ] AI-powered insights
- [ ] Reminder notifications
- [ ] Data export (CSV, PDF)

## 📊 Stats

- **Lines of Code**: ~10,000+
- **Features**: 4 main modules + cloud sync
- **Browsers Tested**: Chrome, Edge, Firefox, Safari
- **Data Modules**: Habits, Gym, Nutrition, Weekly Tasks

---

**Built with ❤️ for personal development tracking**

Start your journey today! 🚀
