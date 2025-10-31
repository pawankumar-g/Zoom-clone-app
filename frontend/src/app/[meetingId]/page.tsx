"use client";

import { useCallback, useEffect, useRef, useState, use } from 'react';
import io from "socket.io-client";
import { 
    Video, 
    VideoOff, 
    Mic, 
    MicOff, 
    Monitor, 
    MonitorOff, 
    MessageCircle, 
    PhoneOff,
    X
} from 'lucide-react';
import server from '@/lib/environment';

const server_url = server;
const peerConfigConnections = { "iceServers": [{ "urls": "stun:stun.l.google.com:19302" }] };

interface VideoStream {
    socketId: string;
    stream: MediaStream;
    autoplay: boolean;
    playsinline: boolean;
}

interface Message {
    sender: string;
    data: string;
}

export default function VideoMeetComponent({ params }: { params: Promise<{ meetingId: string }> }) {
    const resolvedParams = use(params);
    const meetingId = resolvedParams.meetingId;
    const socketRef = useRef<any>();
    const socketIdRef = useRef<string>();
    const localVideoref = useRef<HTMLVideoElement>(null);
    const localStreamRef = useRef<MediaStream>();
    const connectionsRef = useRef<{ [key: string]: RTCPeerConnection }>({});
    const isInitialMount = useRef(true);

    const [mediaState, setMediaState] = useState({
        video: true,
        audio: true,
    });
    
    const [screen, setScreen] = useState(false);
    const [showModal, setModal] = useState(false);
    const [screenAvailable, setScreenAvailable] = useState(false);
    const [messages, setMessages] = useState<Message[]>([]);
    const [message, setMessage] = useState("");
    const [newMessages, setNewMessages] = useState(0);
    const [askForUsername, setAskForUsername] = useState(true);
    const [username, setUsername] = useState("");
    const [videos, setVideos] = useState<VideoStream[]>([]);
    const [permissionError, setPermissionError] = useState<any>(null);
    const [permissionRetryCount, setPermissionRetryCount] = useState(0);
    const [showPermissionHelp, setShowPermissionHelp] = useState(false);
    const [browserCompatibility, setBrowserCompatibility] = useState({
        supported: true,
        issues: [] as string[]
    });

    // Browser compatibility check
    const checkBrowserCompatibility = () => {
        const issues: string[] = [];
        let supported = true;

        // Check for getUserMedia support
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            issues.push('getUserMedia not supported');
            supported = false;
        }

        // Check for WebRTC support
        if (!window.RTCPeerConnection) {
            issues.push('WebRTC not supported');
            supported = false;
        }

        // Check for HTTPS requirement
        if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
            issues.push('HTTPS required for camera access');
            supported = false;
        }

        // Check browser version (basic check)
        const userAgent = navigator.userAgent;
        if (userAgent.includes('Chrome') && parseInt(userAgent.match(/Chrome\/(\d+)/)?.[1] || '0') < 53) {
            issues.push('Chrome version too old (need 53+)');
            supported = false;
        }

        if (userAgent.includes('Firefox') && parseInt(userAgent.match(/Firefox\/(\d+)/)?.[1] || '0') < 36) {
            issues.push('Firefox version too old (need 36+)');
            supported = false;
        }

        if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
            const safariVersion = parseInt(userAgent.match(/Version\/(\d+)/)?.[1] || '0');
            if (safariVersion < 11) {
                issues.push('Safari version too old (need 11+)');
                supported = false;
            }
        }

        setBrowserCompatibility({ supported, issues });
        return supported;
    };

    const getPermissions = async () => {
        try {
            // Clear any previous permission errors
            setPermissionError(null);
            
            // Request permissions and get stream
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setMediaState({ video: true, audio: true });
            if (localVideoref.current) {
                localVideoref.current.srcObject = stream; 
            }
            localStreamRef.current = stream;
            // Check for screen sharing capability
            if (navigator.mediaDevices.getDisplayMedia) {
                setScreenAvailable(true);
            }
            // Reset retry count on success
            setPermissionRetryCount(0);
        } catch (error: any) {
            console.error("Error getting media permissions", error);
            
            if (error.name === 'NotAllowedError') {
                setPermissionError({
                    type: 'permission_denied',
                    message: 'Camera and microphone permissions were denied. Please allow access and try again.',
                    canRetry: true
                });
                
                // Try audio-only fallback
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
                    setMediaState({ video: false, audio: true });
                    if (localVideoref.current) {
                        localVideoref.current.srcObject = stream;
                    }
                    localStreamRef.current = stream;
                    setPermissionError({
                        type: 'video_only_denied',
                        message: 'Camera permission denied, but microphone is working. You can still participate with audio only.',
                        canRetry: true
                    });
                } catch (audioErr) {
                    console.error("Could not get audio permissions", audioErr);
                    setPermissionError({
                        type: 'all_denied',
                        message: 'Both camera and microphone permissions were denied. Please enable them in your browser settings.',
                        canRetry: true
                    });
                }
            } else if (error.name === 'NotFoundError') {
                setPermissionError({
                    type: 'no_devices',
                    message: 'No camera or microphone found. Please connect a device to use the video call features.',
                    canRetry: true
                });
            } else if (error.name === 'NotReadableError') {
                setPermissionError({
                    type: 'device_in_use',
                    message: 'Camera or microphone is being used by another application. Please close other apps and try again.',
                    canRetry: true
                });
            } else {
                setPermissionError({
                    type: 'unknown_error',
                    message: 'Could not access camera or microphone. Please check your devices and permissions.',
                    canRetry: true
                });
            }
        }
    };

    useEffect(() => {
        const checkPermissions = async () => {
            // Check if we're on HTTPS or localhost
            if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
                setPermissionError({
                    type: 'https_required',
                    message: 'Camera access requires a secure connection (HTTPS) or localhost. Please use HTTPS or run on localhost.',
                    canRetry: false
                });
                return;
            }

            try {
                // Check if permissions API is supported
                if (!navigator.permissions) {
                    console.log("Permissions API not supported, proceeding with media request");
                    return;
                }

                const videoPermission = await navigator.permissions.query({ name: 'camera' as PermissionName });
                const audioPermission = await navigator.permissions.query({ name: 'microphone' as PermissionName });

                if (videoPermission.state === 'granted') {
                    console.log("Camera permission granted.");
                } else if (videoPermission.state === 'denied') {
                    console.log("Camera permission denied.");
                    setPermissionError({
                        type: 'camera_denied',
                        message: 'Camera permission has been denied. Please enable it in your browser settings.',
                        canRetry: true
                    });
                }

                if (audioPermission.state === 'granted') {
                    console.log("Microphone permission granted.");
                } else if (audioPermission.state === 'denied') {
                    console.log("Microphone permission denied.");
                    setPermissionError({
                        type: 'microphone_denied',
                        message: 'Microphone permission has been denied. Please enable it in your browser settings.',
                        canRetry: true
                    });
                }
            } catch (error) {
                console.error("Error checking permissions:", error);
                // Continue with media request even if permission check fails
            }
        };

        // Check browser compatibility first
        if (!checkBrowserCompatibility()) {
            return;
        }

        checkPermissions();
        getPermissions();

        return () => {
            // Clean up stream when component unmounts
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    let getMedia = () => {
        connectToSocketServer();
    };

    const getUserMediaSuccess = useCallback((stream: MediaStream) => {
        try {
            localStreamRef.current?.getTracks().forEach(track => track.stop());
        } catch (e) { console.log(e) }

        localStreamRef.current = stream;
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream;
        }

        const connections = connectionsRef.current;
        for (const id in connections) {
            if (id === socketIdRef.current) continue;

            // Replace tracks for existing connections
            const senders = connections[id].getSenders();
            senders.forEach(sender => {
                if (sender.track?.kind === 'video' && stream.getVideoTracks().length > 0) {
                    sender.replaceTrack(stream.getVideoTracks()[0]);
                }
                if (sender.track?.kind === 'audio' && stream.getAudioTracks().length > 0) {
                    sender.replaceTrack(stream.getAudioTracks()[0]);
                }
            });
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setMediaState(prevState => ({
                ...prevState,
                video: false, audio: false 
            }));

            try {
                let tracks = localVideoref.current?.srcObject ? (localVideoref.current.srcObject as MediaStream).getTracks() : [];
                tracks.forEach(track => track.stop());
            } catch (e) { console.log(e) }

            let blackSilence = (...args: any[]) => new MediaStream([black(...args), silence()]);
            const newStream = blackSilence();
            localStreamRef.current = newStream;
            if (localVideoref.current) {
                localVideoref.current.srcObject = newStream;
            }

            const connections = connectionsRef.current;
            for (const id in connections) {
                const senders = connections[id].getSenders();
                senders.forEach(sender => {
                    if (sender.track?.kind === 'video' && newStream.getVideoTracks().length > 0) {
                        sender.replaceTrack(newStream.getVideoTracks()[0]);
                    }
                    if (sender.track?.kind === 'audio' && newStream.getAudioTracks().length > 0) {
                        sender.replaceTrack(newStream.getAudioTracks()[0]);
                    }
                });
            }
        });
    }, [setMediaState]);

    const getUserMedia = useCallback(() => {
        if (localStreamRef.current) {
            navigator.mediaDevices.getUserMedia({ video: mediaState.video, audio: mediaState.audio })
                .then(getUserMediaSuccess)
                .catch((e) => console.log(e));
        } 
    }, [mediaState.video, mediaState.audio, getUserMediaSuccess]);

    useEffect(() => {
        // This effect handles media state changes (video/audio toggle).
        // We skip the initial render because media is already fetched.
        if (isInitialMount.current) {
            isInitialMount.current = false;
        } else {
            getUserMedia();
        }
    }, [mediaState.video, mediaState.audio, getUserMedia]);

    const getDisplayMediaSuccess = useCallback((stream: MediaStream) => {
        console.log("HERE");
        try {
            localStreamRef.current?.getTracks().forEach(track => track.stop());
        } catch (e) { console.log(e) }

        localStreamRef.current = stream;
        if (localVideoref.current) {
            localVideoref.current.srcObject = stream;
        }

        const connections = connectionsRef.current;
        for (const id in connections) {
            if (id === socketIdRef.current) continue;

            const videoTrack = stream.getVideoTracks()[0];
            const sender = connections[id].getSenders().find(s => s.track && s.track.kind === 'video');
            if (sender && videoTrack) {
                sender.replaceTrack(videoTrack);
            }
        }

        stream.getTracks().forEach(track => track.onended = () => {
            setScreen(false);

            try {
                let tracks = localVideoref.current?.srcObject ? (localVideoref.current.srcObject as MediaStream).getTracks() : [];
                tracks.forEach(track => track.stop());
            } catch (e) { console.log(e) }

            let blackSilence = (...args: any[]) => new MediaStream([black(...args), silence()]);
            localStreamRef.current = blackSilence();
            if (localVideoref.current) {
                localVideoref.current.srcObject = localStreamRef.current;
            }

            getUserMedia();
        });
    }, [setScreen, getUserMedia]);

    const getDisplayMedia = useCallback(() => {
        if (screen) {
            if (navigator.mediaDevices.getDisplayMedia) {
                navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
                    .then(getDisplayMediaSuccess)
                    .catch((e) => console.log(e));
            }
        }
    }, [screen, getDisplayMediaSuccess]);

    let gotMessageFromServer = (fromId: string, message: string) => {
        const signal = JSON.parse(message);
        const connections = connectionsRef.current;

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId]?.setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(async () => {
                    if (signal.sdp.type === 'offer') {
                        try {
                            const description = await connections[fromId].createAnswer();
                            await connections[fromId].setLocalDescription(description);
                            socketRef.current.emit('signal', fromId, JSON.stringify({ 'sdp': connections[fromId].localDescription }));
                        } catch (e) {
                            console.log(e);
                        }
                    }
                }).catch(e => console.log(e));
            }

            if (signal.ice) {
                connections[fromId]?.addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log("ICE Candidate Error", e));
            }
        }
    };

    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url, { secure: false });

        socketRef.current.on('signal', gotMessageFromServer);

        socketRef.current.on('connect', () => {
            socketRef.current.emit('join-call', window.location.href);
            socketIdRef.current = socketRef.current.id;

            socketRef.current.on('chat-message', addMessage);

            socketRef.current.on('user-left', (id: string) => {
                setVideos((videos) => videos.filter((video) => video.socketId !== id));
            });

            socketRef.current.on('user-joined', (id: string, clients: string[]) => {
                clients.forEach((socketListId) => {
                    const connections = connectionsRef.current;
                    connections[socketListId] = new RTCPeerConnection(peerConfigConnections);
                    // Wait for their ice candidate       
                    connections[socketListId].onicecandidate = function (event) {
                        if (event.candidate != null) {
                            socketRef.current.emit('signal', socketListId, JSON.stringify({ 'ice': event.candidate }));
                        }
                    };

                    // Wait for their video stream (modern way)
                    connections[socketListId].ontrack = (event) => {
                        const stream = event.streams[0];
                        setVideos(prevVideos => {
                            // Avoid adding duplicate videos
                            if (prevVideos.some(v => v.socketId === socketListId)) {
                                return prevVideos; // Or update stream if necessary
                            }
                            return [...prevVideos, {
                                socketId: socketListId,
                                stream: stream,
                                autoplay: true,
                                playsinline: true
                            }];
                        });
                    };

                    // Add the local video stream
                    if (localStreamRef.current) {
                        localStreamRef.current.getTracks().forEach(track => {
                            connections[socketListId].addTrack(track, localStreamRef.current!);
                        });
                    } else {
                        let blackSilence = (...args: any[]) => new MediaStream([black(...args), silence()]);
                        const silentStream = blackSilence();
                        silentStream.getTracks().forEach(track => {
                            connections[socketListId].addTrack(track, silentStream);
                        });
                    }
                });

                if (id === socketIdRef.current) {
                    const connections = connectionsRef.current;
                    for (const id2 in connections) {
                        if (id2 === socketIdRef.current) continue;

                        connections[id2].createOffer().then(async (description) => {
                            try {
                                await connections[id2].setLocalDescription(description);
                                socketRef.current.emit('signal', id2, JSON.stringify({ 'sdp': connections[id2].localDescription }));
                            } catch (e) {
                                console.log(e);
                            }
                        });
                    }
                }
            });
        });
    };

    let silence = () => {
        let ctx = new AudioContext();
        let oscillator = ctx.createOscillator();
        let dst = oscillator.connect(ctx.createMediaStreamDestination());
        oscillator.start();
        ctx.resume();
        return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
    };

    let black = ({ width = 640, height = 480 }: { width?: number; height?: number } = {}) => {
        let canvas = Object.assign(document.createElement("canvas"), { width, height });
        canvas.getContext('2d')?.fillRect(0, 0, width, height);
        let stream = canvas.captureStream();
        return Object.assign(stream.getVideoTracks()[0], { enabled: false });
    };

    let handleVideo = () => {
        setMediaState(prevState => ({ ...prevState, video: !prevState.video }));
    };

    let handleAudio = () => {
        setMediaState(prevState => ({ ...prevState, audio: !prevState.audio }));
    };

    useEffect(() => {
        getDisplayMedia();
    }, [screen, getDisplayMedia]);

    let handleScreen = () => {
        setScreen(prevScreen => !prevScreen);
    };

    let handleEndCall = () => {
        try {
            let tracks = localVideoref.current?.srcObject ? (localVideoref.current.srcObject as MediaStream).getTracks() : [];
            tracks.forEach(track => track.stop());
        } catch (e) { }
        window.location.href = "/";
    };

    const addMessage = (data: string, sender: string, socketIdSender: string) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);
        if (socketIdSender !== socketIdRef.current) {
            setNewMessages((prevNewMessages) => prevNewMessages + 1);
        }
    };

    useEffect(() => {
        if (showModal) {
            setNewMessages(0);
        }
    }, [showModal]);

    let sendMessage = () => {
        console.log(socketRef.current);
        socketRef.current.emit('chat-message', message, username);
        setMessage("");
    };

    let connect = () => {
        setAskForUsername(false);
        getMedia();
    };

    const retryPermissions = async () => {
        setPermissionRetryCount(prev => prev + 1);
        setPermissionError(null);
        await getPermissions();
    };

    const openPermissionHelp = () => {
        setShowPermissionHelp(true);
    };

    const closePermissionHelp = () => {
        setShowPermissionHelp(false);
    };

    return (
        <div className="min-h-screen bg-gray-900">
            {askForUsername === true ? (
                <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center p-6">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                        <div className="text-center mb-8">
                            <h2 className="text-3xl font-bold text-gray-800 mb-2">Join Meeting</h2>
                            <p className="text-gray-600">Meeting ID: <span className="font-mono font-bold text-blue-600">{meetingId}</span></p>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                                    Your Name
                                </label>
                                <input
                                    id="username"
                                    type="text"
                                    value={username || ''}
                                    onChange={e => setUsername(e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="Enter your name"
                                />
                            </div>

                            <button
                                onClick={connect}
                                disabled={!username.trim()}
                                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                            >
                                Join Meeting
                            </button>

                            {/* Browser Compatibility Warning */}
                            {!browserCompatibility.supported && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-yellow-800 mb-2">⚠️ Browser Compatibility Issue</h4>
                                    <p className="text-yellow-700 text-sm mb-2">Your browser may not fully support video calling features:</p>
                                    <ul className="text-yellow-700 text-sm list-disc list-inside">
                                        {browserCompatibility.issues.map((issue, index) => (
                                            <li key={index}>{issue}</li>
                                        ))}
                                    </ul>
                                    <p className="text-yellow-700 text-sm mt-2">Please try using a modern browser like Chrome, Firefox, or Safari.</p>
                                </div>
                            )}

                            {/* Permission Error Display */}
                            {permissionError && (
                                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                                    <h4 className="font-semibold text-red-800 mb-2">⚠️ Permission Issue</h4>
                                    <p className="text-red-700 text-sm mb-3">{permissionError.message}</p>
                                    {permissionError.canRetry && (
                                        <div className="flex gap-2">
                                            <button 
                                                onClick={retryPermissions}
                                                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
                                            >
                                                Try Again ({permissionRetryCount}/3)
                                            </button>
                                            <button 
                                                onClick={openPermissionHelp}
                                                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors text-sm"
                                            >
                                                How to Fix
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="mt-8">
                            <video 
                                ref={localVideoref} 
                                autoPlay 
                                muted 
                                className="w-full h-48 bg-gray-900 rounded-lg object-cover"
                            />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="relative h-screen bg-gray-900">
                    {/* Meeting Header */}
                    <div className="absolute top-4 left-4 right-4 z-10">
                        <div className="bg-black bg-opacity-50 rounded-lg p-4 text-white">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-lg font-semibold">Meeting ID: {meetingId}</h1>
                                    <p className="text-sm text-gray-300">You: {username}</p>
                                </div>
                                <div className="flex items-center space-x-4 text-sm">
                                    <span className="bg-green-500 px-2 py-1 rounded">Connected</span>
                                    <span>{videos.length + 1} participant{videos.length !== 0 ? 's' : ''}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Chat Modal */}
                    {showModal && (
                        <div className="absolute right-4 top-20 h-96 w-80 bg-white shadow-2xl z-50 flex flex-col rounded-lg">
                            <div className="p-4 border-b border-gray-200">
                                <div className="flex items-center justify-between">
                                    <h1 className="text-lg font-semibold text-gray-800">Chat</h1>
                                    <button
                                        onClick={() => setModal(false)}
                                        className="text-gray-500 hover:text-gray-700"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 p-4 overflow-y-auto">
                                {messages.length !== 0 ? (
                                    messages.map((item, index) => (
                                        <div key={index} className="mb-3">
                                            <p className="font-semibold text-gray-800 text-sm">{item.sender}</p>
                                            <p className="text-gray-600 text-sm">{item.data}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-gray-500 text-sm">No messages yet</p>
                                )}
                            </div>

                            <div className="p-4 border-t border-gray-200">
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={message || ''}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Type a message..."
                                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                        onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                    />
                                    <button
                                        onClick={sendMessage}
                                        className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm"
                                    >
                                        Send
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Video Grid - Optimized for 2 users */}
                    <div className="h-full pt-20 pb-24 flex items-center justify-center">
                        {videos.length === 0 ? (
                            <div className="text-center text-white">
                                <div className="w-80 h-60 bg-gray-800 rounded-lg flex items-center justify-center mb-4">
                                    <div className="text-center">
                                        <div className="w-16 h-16 bg-gray-600 rounded-full mx-auto mb-2 flex items-center justify-center">
                                            <VideoOff className="h-8 w-8" />
                                        </div>
                                        <p className="text-sm">Waiting for others to join...</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 w-full max-w-4xl px-4">
                                {videos.map((video) => (
                                    <RemoteVideo key={video.socketId} stream={video.stream} socketId={video.socketId} />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Local Video - Smaller and positioned better */}
                    <video 
                        className="absolute bottom-24 right-4 h-32 w-auto bg-gray-800 rounded-lg object-cover shadow-lg"
                        ref={localVideoref} 
                        autoPlay 
                        muted 
                    />

                    {/* Control Buttons */}
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 p-4">
                        <div className="flex justify-center space-x-4">
                            <button
                                onClick={handleVideo}
                                className={`p-3 rounded-full transition-colors ${
                                    mediaState.video 
                                        ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                                        : 'bg-red-600 hover:bg-red-700 text-white'
                                }`}
                                title={mediaState.video ? "Turn off camera" : "Turn on camera"}
                            >
                                {mediaState.video ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
                            </button>

                            <button
                                onClick={handleAudio}
                                className={`p-3 rounded-full transition-colors ${
                                    mediaState.audio 
                                        ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                                        : 'bg-red-600 hover:bg-red-700 text-white'
                                }`}
                                title={mediaState.audio ? "Mute microphone" : "Unmute microphone"}
                            >
                                {mediaState.audio ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
                            </button>

                            {screenAvailable === true && (
                                <button
                                    onClick={handleScreen}
                                    className={`p-3 rounded-full transition-colors ${
                                        screen 
                                            ? 'bg-red-600 hover:bg-red-700 text-white' 
                                            : 'bg-gray-700 hover:bg-gray-600 text-white'
                                    }`}
                                    title={screen ? "Stop sharing screen" : "Share screen"}
                                >
                                    {screen ? <MonitorOff className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
                                </button>
                            )}

                            <button
                                onClick={() => setModal(!showModal)}
                                className="relative p-3 bg-gray-700 hover:bg-gray-600 text-white rounded-full transition-colors"
                                title="Open chat"
                            >
                                <MessageCircle className="h-5 w-5" />
                                {newMessages > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                        {newMessages > 9 ? '9+' : newMessages}
                                    </span>
                                )}
                            </button>

                            <button
                                onClick={handleEndCall}
                                className="p-3 bg-red-600 hover:bg-red-700 text-white rounded-full transition-colors"
                                title="End call"
                            >
                                <PhoneOff className="h-5 w-5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Permission Help Modal */}
            {showPermissionHelp && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto">
                        <div className="p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-2xl font-bold text-gray-800">How to Fix Camera Permission Issues</h2>
                                <button
                                    onClick={closePermissionHelp}
                                    className="text-gray-500 hover:text-gray-700"
                                >
                                    <X className="h-6 w-6" />
                                </button>
                            </div>
                            
                            <div className="space-y-6">
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800 mb-2">🔒 HTTPS Requirement</h3>
                                    <p className="text-gray-600 mb-2">Modern browsers require HTTPS for camera access. Make sure you're using:</p>
                                    <ul className="list-disc list-inside text-gray-600 space-y-1">
                                        <li><strong>HTTPS:</strong> https://yourdomain.com</li>
                                        <li><strong>Localhost:</strong> http://localhost:3000 (for development)</li>
                                    </ul>
                                </div>

                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800 mb-2">🌐 Browser Settings</h3>
                                    <p className="text-gray-600 mb-2">If permissions are denied, follow these steps:</p>
                                    
                                    <div className="space-y-4">
                                        <div>
                                            <h4 className="font-medium text-gray-800">Chrome/Edge:</h4>
                                            <ol className="list-decimal list-inside text-gray-600 space-y-1 ml-4">
                                                <li>Click the lock icon in the address bar</li>
                                                <li>Set Camera and Microphone to "Allow"</li>
                                                <li>Refresh the page</li>
                                            </ol>
                                        </div>

                                        <div>
                                            <h4 className="font-medium text-gray-800">Firefox:</h4>
                                            <ol className="list-decimal list-inside text-gray-600 space-y-1 ml-4">
                                                <li>Click the shield icon in the address bar</li>
                                                <li>Click "Permissions"</li>
                                                <li>Set Camera and Microphone to "Allow"</li>
                                                <li>Refresh the page</li>
                                            </ol>
                                        </div>

                                        <div>
                                            <h4 className="font-medium text-gray-800">Safari:</h4>
                                            <ol className="list-decimal list-inside text-gray-600 space-y-1 ml-4">
                                                <li>Go to Safari → Preferences → Websites</li>
                                                <li>Select Camera and Microphone</li>
                                                <li>Set to "Allow" for your site</li>
                                                <li>Refresh the page</li>
                                            </ol>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-lg font-semibold text-gray-800 mb-2">🔧 Device Issues</h3>
                                    <ul className="list-disc list-inside text-gray-600 space-y-1">
                                        <li>Make sure no other apps are using your camera</li>
                                        <li>Check if your camera is working in other applications</li>
                                        <li>Try unplugging and reconnecting USB cameras</li>
                                        <li>Restart your browser</li>
                                    </ul>
                                </div>
                            </div>

                            <div className="mt-8 text-right">
                                <button
                                    onClick={closePermissionHelp}
                                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    Got it!
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

const RemoteVideo = ({ stream, socketId }: { stream: MediaStream; socketId: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div className="relative w-full max-w-4xl mx-auto">
            <video 
                data-socket={socketId} 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-96 bg-gray-800 rounded-lg object-cover shadow-lg"
            />
            <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white px-3 py-1 rounded text-sm">
                Participant
            </div>
        </div>
    );
};
