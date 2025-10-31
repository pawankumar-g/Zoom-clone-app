# Simple Video Call App

A simplified Zoom clone that allows 2 users to easily join and have video calls.

## Features

- **Simple Landing Page**: Just two options - Create Meeting or Join Meeting
- **No Registration Required**: Users can join immediately with just a name
- **Easy Meeting Creation**: Click "Start Meeting" to generate a unique meeting ID
- **Simple Join Process**: Enter a meeting ID to join an existing meeting
- **Clean Video Interface**: Optimized for 2-person video calls
- **Built-in Chat**: Send messages during the call
- **Screen Sharing**: Share your screen with the other participant
- **Camera & Microphone Controls**: Toggle video and audio on/off

## How to Use

### Starting the Application

1. **Start the Backend Server**:
   ```bash
   cd backend
   npm start
   ```
   The backend will run on `http://localhost:8000`

2. **Start the Frontend Server**:
   ```bash
   cd frontend
   npm run dev
   ```
   The frontend will run on `http://localhost:3000`

3. **Make sure MongoDB is running** (required for the backend)

### Using the Video Call App

1. **Open your browser** and go to `http://localhost:3000`

2. **To Create a Meeting**:
   - Click "Start Meeting"
   - Enter your name when prompted
   - Allow camera and microphone permissions
   - Share the meeting ID with the person you want to call

3. **To Join a Meeting**:
   - Enter the meeting ID in the input field
   - Click "Join"
   - Enter your name when prompted
   - Allow camera and microphone permissions

4. **During the Call**:
   - Use the control buttons at the bottom to toggle camera/microphone
   - Click the chat icon to send messages
   - Use the screen share button to share your screen
   - Click the red phone button to end the call

## Technical Details

- **Frontend**: Next.js with TypeScript and Tailwind CSS
- **Backend**: Node.js with Express and Socket.IO
- **Real-time Communication**: WebRTC for video/audio, Socket.IO for signaling
- **Database**: MongoDB for storing meeting data

## Browser Requirements

- Modern browser with WebRTC support (Chrome, Firefox, Safari, Edge)
- HTTPS connection (or localhost for development)
- Camera and microphone permissions

## Meeting Flow

1. User visits the landing page
2. Creates a meeting (generates unique ID) or joins existing meeting
3. Enters name and allows media permissions
4. Connects to the meeting room via WebRTC
5. Can toggle camera/mic, chat, and share screen
6. Ends call to return to landing page

The app is designed to be as simple as possible while providing all essential video calling features for 2 users.