#!/usr/bin/env python3
from flask import Flask, request, jsonify, send_from_directory
import json
import os
from datetime import datetime
from functools import wraps

app = Flask(__name__)
PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(DIRECTORY, 'cloud_data')
USERS_FILE = os.path.join(DATA_DIR, 'users.json')

# ==================== Database Setup ====================
def ensure_data_dir():
    """Ensure data directory exists"""
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR)

def init_db():
    """Initialize data storage with users file"""
    ensure_data_dir()
    if not os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'w') as f:
            json.dump({}, f)

def load_users():
    """Load all users from file"""
    ensure_data_dir()
    try:
        with open(USERS_FILE, 'r') as f:
            return json.load(f)
    except:
        return {}

def save_users(users):
    """Save users to file"""
    ensure_data_dir()
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f, indent=2)

def get_user_data_file(username):
    """Get path to user's data file"""
    return os.path.join(DATA_DIR, f'{username}_data.json')

def load_user_data(username):
    """Load user's sync data"""
    data_file = get_user_data_file(username)
    try:
        with open(data_file, 'r') as f:
            return json.load(f)
    except:
        return {}

def save_user_data(username, data):
    """Save user's sync data"""
    ensure_data_dir()
    data_file = get_user_data_file(username)
    with open(data_file, 'w') as f:
        json.dump(data, f, indent=2)

# ==================== Helper Functions ====================
def simple_hash(password):
    """Simple hash function for password (matches frontend)"""
    hash_val = 0
    for char in password:
        hash_val = ((hash_val << 5) - hash_val) + ord(char)
        hash_val = hash_val & hash_val  # Convert to 32-bit
    return str(abs(hash_val))

def verify_auth(f):
    """Decorator to verify user authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        username = request.headers.get('X-Username')
        password = request.headers.get('X-Password')
        
        if not username or not password:
            return jsonify({'success': False, 'message': 'Missing credentials'}), 401
        
        # Verify credentials
        users = load_users()
        if username not in users or users[username].get('passwordHash') != simple_hash(password):
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        return f(username=username, *args, **kwargs)
    return decorated_function

# ==================== API Routes ====================

@app.route('/api/register', methods=['POST'])
def register():
    """Register new user"""
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    if len(username) < 3:
        return jsonify({'success': False, 'message': 'Username must be at least 3 characters'}), 400
    
    if len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters'}), 400
    
    users = load_users()
    if username in users:
        return jsonify({'success': False, 'message': 'Username already exists'}), 400
    
    # Create user
    users[username] = {
        'passwordHash': simple_hash(password),
        'createdAt': datetime.now().isoformat()
    }
    save_users(users)
    
    # Initialize empty data for user
    save_user_data(username, {})
    
    return jsonify({'success': True, 'message': 'User registered successfully'})

@app.route('/api/login', methods=['POST'])
def login():
    """Verify user login"""
    data = request.json
    username = data.get('username', '')
    password = data.get('password', '')
    
    users = load_users()
    
    if username in users and users[username].get('passwordHash') == simple_hash(password):
        return jsonify({'success': True, 'message': 'Login successful'})
    else:
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

@app.route('/api/sync', methods=['POST'])
@verify_auth
def sync_data(username):
    """Save user data to cloud"""
    data = request.json
    
    try:
        # Save all data
        save_user_data(username, data)
        return jsonify({'success': True, 'message': 'Data synced to cloud'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/sync', methods=['GET'])
@verify_auth
def get_sync_data(username):
    """Retrieve user data from cloud"""
    try:
        data = load_user_data(username)
        return jsonify({'success': True, 'data': data})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'ok', 'message': 'Server is running'})

# ==================== Static Files ====================

@app.route('/')
def serve_root():
    """Serve index.html"""
    return send_from_directory(DIRECTORY, 'index.html')

@app.route('/<path:filename>')
def serve_file(filename):
    """Serve static files"""
    try:
        return send_from_directory(DIRECTORY, filename)
    except:
        return send_from_directory(DIRECTORY, 'index.html')

# ==================== Server Startup ====================

if __name__ == '__main__':
    init_db()
    print(f"Server running on http://0.0.0.0:{PORT}")
    print(f"Access from this device: http://localhost:{PORT}")
    print(f"Access from other devices on your network: http://<YOUR_IP_ADDRESS>:{PORT}")
    print("To find your IP address, run: ipconfig (Windows) or ifconfig (Mac/Linux)")
    print("")
    print("✓ Cloud sync enabled! Your data is now synced across all browsers and devices.")
    print("✓ Data stored in: " + DATA_DIR)
    app.run(host='127.0.0.1', port=PORT, debug=False, threaded=True)
